var builder = WebApplication.CreateBuilder(args);

// Cấu hình YARP Reverse Proxy từ appsettings.json
builder.Services.AddReverseProxy()
    .LoadFromConfig(builder.Configuration.GetSection("ReverseProxy"));

var app = builder.Build();

// Phục vụ giao diện tĩnh Booking Engine (index.html, styles.css, app.js)
app.UseDefaultFiles();
app.UseStaticFiles();

// Ánh xạ Reverse Proxy chuyển tiếp /api/pms/* sang PMS Backend
app.MapReverseProxy();

app.Run();