using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HotelManagement.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddDiningReservations : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "DiningReservations",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ReservationCode = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    VenueId = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: false),
                    VenueName = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    GuestUserId = table.Column<int>(type: "int", nullable: true),
                    GuestName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ReservationDate = table.Column<DateOnly>(type: "date", nullable: false),
                    ReservationTime = table.Column<string>(type: "nvarchar(10)", maxLength: 10, nullable: false),
                    PartySize = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Notes = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DiningReservations", x => x.Id);
                    table.CheckConstraint("CK_DiningReservations_PartySize", "[PartySize] > 0");
                    table.CheckConstraint("CK_DiningReservations_Status", "[Status] IN ('Confirmed', 'Seated', 'Completed', 'Cancelled')");
                    table.ForeignKey(
                        name: "FK_DiningReservations_Users_GuestUserId",
                        column: x => x.GuestUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_DiningReservations_GuestUserId",
                table: "DiningReservations",
                column: "GuestUserId");

            migrationBuilder.CreateIndex(
                name: "IX_DiningReservations_Status_Date",
                table: "DiningReservations",
                columns: new[] { "Status", "ReservationDate" });

            migrationBuilder.CreateIndex(
                name: "UX_DiningReservations_ReservationCode",
                table: "DiningReservations",
                column: "ReservationCode",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "DiningReservations");
        }
    }
}
