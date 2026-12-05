using HotelManagement.Api.Common;
using HotelManagement.Api.Common.Exceptions;
using HotelManagement.Api.Data;
using HotelManagement.Api.Dtos.Payments;
using HotelManagement.Api.Models;
using HotelManagement.Api.Models.Enums;
using HotelManagement.Api.Security;
using HotelManagement.Api.Services.Auth;
using Microsoft.EntityFrameworkCore;

namespace HotelManagement.Api.Services.Payments;

public class PaymentService : IPaymentService
{
    private readonly AppDbContext _db;
    private readonly IClock _clock;

    public PaymentService(AppDbContext db, IClock clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<PaymentDto> AddAsync(int reservationId, CreatePaymentRequest request, CurrentUser currentUser)
    {
        var reservation = await _db.Reservations
            .Include(r => r.Payments)
            .FirstOrDefaultAsync(r => r.Id == reservationId);

        if (reservation is null)
        {
            throw new NotFoundException("Reservation not found.");
        }

        // BR-12: No payment on a Cancelled reservation.
        if (reservation.Status == ReservationStatus.Cancelled)
        {
            throw new ValidationException("Payments cannot be recorded on a cancelled reservation.");
        }

        var method = ValidateAndParsePayment(request);

        // BR-12: Amount must not exceed the remaining balance.
        var totalPaid = reservation.Payments.Sum(p => p.Amount);
        var balance = reservation.TotalPrice - totalPaid;

        if (request.Amount > balance)
        {
            throw new ValidationException($"Payment is higher than the balance ({balance:0.00}).");
        }

        var payment = new Payment
        {
            ReservationId = reservationId,
            Amount = request.Amount,
            Method = method,
            PaidAt = _clock.Now,
            RecordedByUserId = currentUser.Id,
            Notes = AccountHelpers.NormalizeOptional(request.Notes)
        };

        _db.Payments.Add(payment);
        await _db.SaveChangesAsync();

        var staffName = await _db.Users
            .AsNoTracking()
            .Where(u => u.Id == currentUser.Id)
            .Select(u => u.FullName)
            .FirstOrDefaultAsync();

        return ToDto(payment, staffName ?? currentUser.Email);
    }

    public async Task<PaymentListDto> GetByReservationAsync(int reservationId)
    {
        var reservation = await _db.Reservations
            .AsNoTracking()
            .Include(r => r.Payments)
            .ThenInclude(p => p.RecordedByUser)
            .FirstOrDefaultAsync(r => r.Id == reservationId);

        if (reservation is null)
        {
            throw new NotFoundException("Reservation not found.");
        }

        var orderedPayments = reservation.Payments
            .OrderBy(p => p.PaidAt)
            .ThenBy(p => p.Id)
            .Select(p => ToDto(p, p.RecordedByUser?.FullName ?? string.Empty))
            .ToList();

        var totalPaid = orderedPayments.Sum(p => p.Amount);
        var balance = reservation.TotalPrice - totalPaid;

        return new PaymentListDto
        {
            ReservationId = reservation.Id,
            TotalPrice = reservation.TotalPrice,
            TotalPaid = totalPaid,
            Balance = balance,
            Payments = orderedPayments
        };
    }

    private static PaymentMethod ValidateAndParsePayment(CreatePaymentRequest request)
    {
        var errors = new Dictionary<string, string[]>();

        // BR-12 / A21: Amount > 0 and at most 2 decimal places.
        if (request.Amount <= 0)
        {
            errors["amount"] = ["Amount must be greater than 0."];
        }
        else if (decimal.Round(request.Amount, 2) != request.Amount)
        {
            errors["amount"] = ["Amount can have at most 2 decimal places."];
        }

        var methodText = request.Method?.Trim();
        PaymentMethod parsedMethod = default;
        var validMethod = !string.IsNullOrWhiteSpace(methodText)
            && !int.TryParse(methodText, out _)
            && Enum.TryParse(methodText, ignoreCase: true, out parsedMethod)
            && Enum.IsDefined(parsedMethod);

        if (!validMethod)
        {
            errors["method"] = ["Method must be Cash or Card."];
        }

        if (errors.Count > 0)
        {
            throw new ValidationException("Validation failed.", errors);
        }

        return parsedMethod;
    }

    private static PaymentDto ToDto(Payment payment, string recordedByName)
    {
        return new PaymentDto
        {
            Id = payment.Id,
            ReservationId = payment.ReservationId,
            Amount = payment.Amount,
            Method = payment.Method,
            PaidAt = payment.PaidAt,
            RecordedBy = new RecordedByDto
            {
                Id = payment.RecordedByUserId,
                FullName = recordedByName
            },
            Notes = payment.Notes
        };
    }
}
