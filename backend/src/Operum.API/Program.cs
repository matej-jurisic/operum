using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Operum.API.Configuration;
using Operum.API.Seed;
using Operum.Model;
using Operum.Model.Models;
using Prometheus;
using Serilog;

namespace Operum.API;

public partial class Program
{
    public static async Task Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);
        var configuration = builder.Configuration;
        configuration.AddEnvironmentVariables();

        ApiConfiguration.Configure(builder.Services, configuration);

        builder.Host.UseSerilog((context, configuration) =>
            configuration.ReadFrom.Configuration(context.Configuration));

        var app = builder.Build();

        app.UseForwardedHeaders();

        app.UsePathBase("/api");

        app.UseSerilogRequestLogging();

        if (!app.Environment.IsEnvironment("Testing"))
        {
            using var scope = app.Services.CreateScope();

            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
            var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
            var db = scope.ServiceProvider.GetRequiredService<OperumContext>();
            db.Database.Migrate();

            await DataSeeder.SeedTrackerTypesAsync(db);
            await DataSeeder.SeedUsersAsync(userManager, roleManager, configuration);
            await TemplateTrackerSeeder.SeedAsync(db);
        }

        app.UseSwagger();
        if (app.Environment.IsDevelopment())
        {
            app.UseSwaggerUI();
        }

        app.UseHttpsRedirection();

        app.UseCors("CorsPolicy");

        app.UseAuthentication();

        // After authentication, so the limiter can give each signed-in user their own window
        app.UseRateLimiter();

        app.UseHttpMetrics();

        app.UseAuthorization();

        app.MapControllers()
            .RequireRateLimiting("fixed");

        app.MapMetrics().AllowAnonymous();

        try
        {
            Log.Information("Starting web application");
            app.Run();
        }
        catch (Exception ex)
        {
            Log.Fatal(ex, "Application terminated unexpectedly");
        }
        finally
        {
            Log.CloseAndFlush();
        }
    }
}
