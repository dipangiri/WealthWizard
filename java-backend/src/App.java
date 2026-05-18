import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.*;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;

public class App {
  private static final int PORT = Integer.parseInt(System.getenv().getOrDefault("PORT", "5000"));
  private static final String DB_URL = System.getenv().getOrDefault(
      "JDBC_DATABASE_URL",
      "jdbc:h2:file:./data/wealthwizard;AUTO_SERVER=TRUE;DATABASE_TO_UPPER=false"
  );
  private static final Path PUBLIC_DIR = Path.of(System.getenv().getOrDefault("PUBLIC_DIR", "dist/public"));
  private static Database db;

  public static void main(String[] args) throws Exception {
    db = new Database(DB_URL);
    db.initialize();

    HttpServer server = HttpServer.create(new InetSocketAddress("0.0.0.0", PORT), 0);
    server.createContext("/", App::handle);
    server.setExecutor(null);
    server.start();
    System.out.printf("WealthWizard Java backend running on http://0.0.0.0:%d%n", PORT);
  }

  private static void handle(HttpExchange exchange) throws IOException {
    try {
      String path = exchange.getRequestURI().getPath();
      if (path.equals("/health")) {
        sendJson(exchange, 200, Map.of("status", "ok"));
        return;
      }
      if (path.startsWith("/api/")) {
        handleApi(exchange);
        return;
      }
      serveStatic(exchange);
    } catch (BadRequest e) {
      sendJson(exchange, 400, Map.of("message", e.getMessage()));
    } catch (NotFound e) {
      sendJson(exchange, 404, Map.of("message", e.getMessage()));
    } catch (Exception e) {
      e.printStackTrace();
      sendJson(exchange, 500, Map.of("message", "Internal Server Error"));
    }
  }

  private static void handleApi(HttpExchange exchange) throws Exception {
    String method = exchange.getRequestMethod();
    String path = exchange.getRequestURI().getPath();
    List<String> parts = Arrays.stream(path.split("/")).filter(s -> !s.isBlank()).toList();
    if (parts.size() < 2) throw new NotFound("Route not found");

    String resource = parts.get(1);
    Integer id = parts.size() >= 3 ? parseId(parts.get(2)) : null;
    Map<String, String> query = parseQuery(exchange.getRequestURI());

    switch (resource) {
      case "categories" -> handleCategories(exchange, method, id);
      case "transactions" -> handleTransactions(exchange, method, id, query);
      case "budgets" -> handleBudgets(exchange, method, id);
      case "summary" -> handleSummary(exchange, method, query);
      default -> throw new NotFound("Route not found");
    }
  }

  private static void handleCategories(HttpExchange exchange, String method, Integer id) throws Exception {
    if (method.equals("GET") && id == null) {
      sendJson(exchange, 200, db.getCategories());
      return;
    }
    if (method.equals("GET") && id != null) {
      sendJson(exchange, 200, db.getCategory(id).orElseThrow(() -> new NotFound("Category not found")));
      return;
    }
    if (method.equals("POST")) {
      Map<String, Object> body = readBodyObject(exchange);
      sendJson(exchange, 201, db.createCategory(body));
      return;
    }
    if (method.equals("PUT") && id != null) {
      sendJson(exchange, 200, db.updateCategory(id, readBodyObject(exchange)).orElseThrow(() -> new NotFound("Category not found")));
      return;
    }
    if (method.equals("DELETE") && id != null) {
      if (!db.deleteCategory(id)) throw new NotFound("Category not found");
      sendEmpty(exchange, 204);
      return;
    }
    throw new NotFound("Route not found");
  }

  private static void handleTransactions(HttpExchange exchange, String method, Integer id, Map<String, String> query) throws Exception {
    if (method.equals("GET") && id == null) {
      sendJson(exchange, 200, db.getTransactions(query));
      return;
    }
    if (method.equals("GET") && id != null) {
      sendJson(exchange, 200, db.getTransaction(id).orElseThrow(() -> new NotFound("Transaction not found")));
      return;
    }
    if (method.equals("POST")) {
      sendJson(exchange, 201, db.createTransaction(readBodyObject(exchange)));
      return;
    }
    if (method.equals("PUT") && id != null) {
      sendJson(exchange, 200, db.updateTransaction(id, readBodyObject(exchange)).orElseThrow(() -> new NotFound("Transaction not found")));
      return;
    }
    if (method.equals("DELETE") && id != null) {
      if (!db.deleteTransaction(id)) throw new NotFound("Transaction not found");
      sendEmpty(exchange, 204);
      return;
    }
    throw new NotFound("Route not found");
  }

  private static void handleBudgets(HttpExchange exchange, String method, Integer id) throws Exception {
    if (method.equals("GET") && id == null) {
      sendJson(exchange, 200, db.getBudgets());
      return;
    }
    if (method.equals("GET") && id != null) {
      sendJson(exchange, 200, db.getBudget(id).orElseThrow(() -> new NotFound("Budget not found")));
      return;
    }
    if (method.equals("POST")) {
      sendJson(exchange, 201, db.createBudget(readBodyObject(exchange)));
      return;
    }
    if (method.equals("PUT") && id != null) {
      sendJson(exchange, 200, db.updateBudget(id, readBodyObject(exchange)).orElseThrow(() -> new NotFound("Budget not found")));
      return;
    }
    if (method.equals("DELETE") && id != null) {
      if (!db.deleteBudget(id)) throw new NotFound("Budget not found");
      sendEmpty(exchange, 204);
      return;
    }
    throw new NotFound("Route not found");
  }

  private static void handleSummary(HttpExchange exchange, String method, Map<String, String> query) throws Exception {
    if (!method.equals("GET")) throw new NotFound("Route not found");
    LocalDate now = LocalDate.now();
    LocalDate start = query.containsKey("startDate") ? parseDate(query.get("startDate")) : now.withDayOfMonth(1);
    LocalDate end = query.containsKey("endDate") ? parseDate(query.get("endDate")) : YearMonth.from(now).atEndOfMonth();
    sendJson(exchange, 200, db.getSummary(start, end));
  }

  private static Map<String, Object> readBodyObject(HttpExchange exchange) throws IOException {
    String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
    Object parsed = Json.parse(body);
    if (parsed instanceof Map<?, ?> map) {
      Map<String, Object> result = new LinkedHashMap<>();
      for (Map.Entry<?, ?> entry : map.entrySet()) result.put(String.valueOf(entry.getKey()), entry.getValue());
      return result;
    }
    throw new BadRequest("Expected JSON object");
  }

  private static void serveStatic(HttpExchange exchange) throws IOException {
    String requestPath = exchange.getRequestURI().getPath();
    if (requestPath.equals("/")) requestPath = "/index.html";
    Path file = PUBLIC_DIR.resolve(requestPath.substring(1)).normalize();
    if (!file.startsWith(PUBLIC_DIR) || !Files.exists(file) || Files.isDirectory(file)) {
      file = PUBLIC_DIR.resolve("index.html");
    }
    if (!Files.exists(file)) {
      sendJson(exchange, 404, Map.of("message", "Build output not found. Run npm run build first."));
      return;
    }
    byte[] bytes = Files.readAllBytes(file);
    exchange.getResponseHeaders().set("Content-Type", contentType(file));
    exchange.sendResponseHeaders(200, bytes.length);
    try (OutputStream os = exchange.getResponseBody()) {
      os.write(bytes);
    }
  }

  private static String contentType(Path file) {
    String name = file.getFileName().toString();
    if (name.endsWith(".html")) return "text/html; charset=utf-8";
    if (name.endsWith(".css")) return "text/css; charset=utf-8";
    if (name.endsWith(".js")) return "application/javascript; charset=utf-8";
    if (name.endsWith(".png")) return "image/png";
    if (name.endsWith(".svg")) return "image/svg+xml";
    return "application/octet-stream";
  }

  private static void sendJson(HttpExchange exchange, int status, Object value) throws IOException {
    byte[] bytes = Json.stringify(value).getBytes(StandardCharsets.UTF_8);
    exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
    exchange.sendResponseHeaders(status, bytes.length);
    try (OutputStream os = exchange.getResponseBody()) {
      os.write(bytes);
    }
  }

  private static void sendEmpty(HttpExchange exchange, int status) throws IOException {
    exchange.sendResponseHeaders(status, -1);
    exchange.close();
  }

  private static Integer parseId(String value) {
    try {
      return Integer.parseInt(value);
    } catch (NumberFormatException e) {
      throw new BadRequest("Invalid id");
    }
  }

  private static LocalDate parseDate(Object value) {
    if (value == null) throw new BadRequest("Date is required");
    String text = String.valueOf(value);
    if (text.length() >= 10) text = text.substring(0, 10);
    return LocalDate.parse(text);
  }

  private static double requiredDouble(Map<String, Object> body, String key) {
    Object value = body.get(key);
    if (value instanceof Number number) return number.doubleValue();
    if (value != null && !String.valueOf(value).isBlank()) return Double.parseDouble(String.valueOf(value));
    throw new BadRequest(key + " is required");
  }

  private static int requiredInt(Map<String, Object> body, String key) {
    Object value = body.get(key);
    if (value instanceof Number number) return number.intValue();
    if (value != null && !String.valueOf(value).isBlank()) return Integer.parseInt(String.valueOf(value));
    throw new BadRequest(key + " is required");
  }

  private static String requiredString(Map<String, Object> body, String key) {
    Object value = body.get(key);
    if (value == null || String.valueOf(value).isBlank()) throw new BadRequest(key + " is required");
    return String.valueOf(value);
  }

  private static String optionalString(Map<String, Object> body, String key, String fallback) {
    if (!body.containsKey(key) || body.get(key) == null || String.valueOf(body.get(key)).isBlank()) return fallback;
    return String.valueOf(body.get(key));
  }

  private static Map<String, String> parseQuery(URI uri) {
    Map<String, String> query = new LinkedHashMap<>();
    String raw = uri.getRawQuery();
    if (raw == null || raw.isBlank()) return query;
    for (String pair : raw.split("&")) {
      String[] parts = pair.split("=", 2);
      String key = URLDecoder.decode(parts[0], StandardCharsets.UTF_8);
      String value = parts.length > 1 ? URLDecoder.decode(parts[1], StandardCharsets.UTF_8) : "";
      query.put(key, value);
    }
    return query;
  }

  static class Database {
    private final String url;

    Database(String url) {
      this.url = url;
    }

    private Connection connect() throws SQLException {
      return DriverManager.getConnection(url, "sa", "");
    }

    void initialize() throws SQLException, IOException {
      Files.createDirectories(Path.of("data"));
      try (Connection connection = connect(); Statement statement = connection.createStatement()) {
        statement.execute("""
            create table if not exists categories (
              id integer generated by default as identity primary key,
              name varchar(120) not null unique,
              type varchar(20) not null,
              icon varchar(80) not null,
              color varchar(40) not null
            )
            """);
        statement.execute("""
            create table if not exists transactions (
              id integer generated by default as identity primary key,
              amount decimal(12, 2) not null,
              description varchar(255) not null,
              date date not null,
              type varchar(20) not null,
              categoryId integer not null,
              payee varchar(255),
              status varchar(40) not null default 'completed',
              constraint fk_transactions_category foreign key (categoryId) references categories(id)
            )
            """);
        statement.execute("""
            create table if not exists budgets (
              id integer generated by default as identity primary key,
              categoryId integer not null,
              amount decimal(12, 2) not null,
              period varchar(40) not null,
              startDate date not null,
              endDate date not null,
              constraint fk_budgets_category foreign key (categoryId) references categories(id)
            )
            """);
      }
      seed();
    }

    private void seed() throws SQLException {
      if (count("categories") == 0) {
        Object[][] categories = {
            {"Housing", "expense", "home", "#2563eb"},
            {"Food", "expense", "utensils", "#10b981"},
            {"Transportation", "expense", "car", "#7c3aed"},
            {"Entertainment", "expense", "film", "#f59e0b"},
            {"Shopping", "expense", "shopping-bag", "#ef4444"},
            {"Utilities", "expense", "bolt", "#fcd34d"},
            {"Healthcare", "expense", "hospital", "#06b6d4"},
            {"Personal", "expense", "user", "#8b5cf6"},
            {"Income", "income", "briefcase", "#22c55e"},
            {"Other", "expense", "ellipsis-h", "#6b7280"}
        };
        for (Object[] category : categories) {
          createCategory(Map.of("name", category[0], "type", category[1], "icon", category[2], "color", category[3]));
        }
      }
      if (count("transactions") == 0) {
        LocalDate now = LocalDate.now();
        createTransaction(seedTransaction(2500, "Monthly Salary", now.withDayOfMonth(Math.min(15, now.lengthOfMonth())), "income", categoryId("Income"), null));
        createTransaction(seedTransaction(1200, "Apartment Rent", now.withDayOfMonth(5), "expense", categoryId("Housing"), "Landlord"));
        createTransaction(seedTransaction(350, "Grocery Shopping", now.withDayOfMonth(10), "expense", categoryId("Food"), "Market"));
        createTransaction(seedTransaction(180, "Gas and Car Maintenance", now.withDayOfMonth(8), "expense", categoryId("Transportation"), "Auto Shop"));
        createTransaction(seedTransaction(75, "Movie Night", now.withDayOfMonth(20), "expense", categoryId("Entertainment"), "Cinema"));
        createTransaction(seedTransaction(120, "Electricity Bill", now.withDayOfMonth(17), "expense", categoryId("Utilities"), "Power Company"));
      }
    }

    private Map<String, Object> seedTransaction(double amount, String description, LocalDate date, String type, int categoryId, String payee) {
      Map<String, Object> value = new LinkedHashMap<>();
      value.put("amount", amount);
      value.put("description", description);
      value.put("date", date.toString());
      value.put("type", type);
      value.put("categoryId", categoryId);
      value.put("payee", payee);
      value.put("status", "completed");
      return value;
    }

    private long count(String table) throws SQLException {
      try (Connection connection = connect(); Statement statement = connection.createStatement(); ResultSet rs = statement.executeQuery("select count(*) from " + table)) {
        rs.next();
        return rs.getLong(1);
      }
    }

    private int categoryId(String name) throws SQLException {
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement("select id from categories where name = ?")) {
        statement.setString(1, name);
        try (ResultSet rs = statement.executeQuery()) {
          if (rs.next()) return rs.getInt("id");
        }
      }
      throw new SQLException("Missing category: " + name);
    }

    List<Map<String, Object>> getCategories() throws SQLException {
      try (Connection connection = connect();
           PreparedStatement statement = connection.prepareStatement("select * from categories order by id");
           ResultSet rs = statement.executeQuery()) {
        List<Map<String, Object>> rows = new ArrayList<>();
        while (rs.next()) rows.add(categoryRow(rs));
        return rows;
      }
    }

    Optional<Map<String, Object>> getCategory(int id) throws SQLException {
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement("select * from categories where id = ?")) {
        statement.setInt(1, id);
        try (ResultSet rs = statement.executeQuery()) {
          return rs.next() ? Optional.of(categoryRow(rs)) : Optional.empty();
        }
      }
    }

    Map<String, Object> createCategory(Map<String, Object> body) throws SQLException {
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement(
          "insert into categories (name, type, icon, color) values (?, ?, ?, ?)", Statement.RETURN_GENERATED_KEYS)) {
        statement.setString(1, requiredString(body, "name"));
        statement.setString(2, requiredString(body, "type"));
        statement.setString(3, requiredString(body, "icon"));
        statement.setString(4, requiredString(body, "color"));
        statement.executeUpdate();
        return getCategory(generatedId(statement)).orElseThrow();
      }
    }

    Optional<Map<String, Object>> updateCategory(int id, Map<String, Object> body) throws SQLException {
      Optional<Map<String, Object>> existing = getCategory(id);
      if (existing.isEmpty()) return Optional.empty();
      Map<String, Object> merged = new LinkedHashMap<>(existing.get());
      merged.putAll(body);
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement(
          "update categories set name = ?, type = ?, icon = ?, color = ? where id = ?")) {
        statement.setString(1, requiredString(merged, "name"));
        statement.setString(2, requiredString(merged, "type"));
        statement.setString(3, requiredString(merged, "icon"));
        statement.setString(4, requiredString(merged, "color"));
        statement.setInt(5, id);
        statement.executeUpdate();
      }
      return getCategory(id);
    }

    boolean deleteCategory(int id) throws SQLException {
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement("delete from categories where id = ?")) {
        statement.setInt(1, id);
        return statement.executeUpdate() > 0;
      }
    }

    Map<String, Object> getTransactions(Map<String, String> query) throws SQLException {
      StringBuilder sql = new StringBuilder("select * from transactions where 1=1");
      List<Object> params = new ArrayList<>();
      if (query.containsKey("startDate")) {
        sql.append(" and date >= ?");
        params.add(java.sql.Date.valueOf(parseDate(query.get("startDate"))));
      }
      if (query.containsKey("endDate")) {
        sql.append(" and date <= ?");
        params.add(java.sql.Date.valueOf(parseDate(query.get("endDate"))));
      }
      if (query.containsKey("type") && !query.get("type").equals("all")) {
        sql.append(" and type = ?");
        params.add(query.get("type"));
      }
      if (query.containsKey("categoryId") && !query.get("categoryId").equals("all")) {
        sql.append(" and categoryId = ?");
        params.add(Integer.parseInt(query.get("categoryId")));
      }
      if (query.containsKey("search") && !query.get("search").isBlank()) {
        sql.append(" and (lower(description) like ? or lower(coalesce(payee, '')) like ?)");
        String term = "%" + query.get("search").toLowerCase() + "%";
        params.add(term);
        params.add(term);
      }

      String countSql = "select count(*) from (" + sql + ") filtered";
      String sortField = switch (query.getOrDefault("sortField", "date")) {
        case "amount" -> "amount";
        case "description" -> "description";
        case "type" -> "type";
        default -> "date";
      };
      String sortDirection = query.getOrDefault("sortDirection", "desc").equalsIgnoreCase("asc") ? "asc" : "desc";
      sql.append(" order by ").append(sortField).append(" ").append(sortDirection).append(", id desc");

      int page = Math.max(1, Integer.parseInt(query.getOrDefault("page", "1")));
      int limit = Math.max(1, Integer.parseInt(query.getOrDefault("limit", "10")));
      sql.append(" limit ? offset ?");

      try (Connection connection = connect()) {
        int total;
        try (PreparedStatement statement = connection.prepareStatement(countSql)) {
          bind(statement, params);
          try (ResultSet rs = statement.executeQuery()) {
            rs.next();
            total = rs.getInt(1);
          }
        }

        List<Object> pageParams = new ArrayList<>(params);
        pageParams.add(limit);
        pageParams.add((page - 1) * limit);
        List<Map<String, Object>> rows = new ArrayList<>();
        try (PreparedStatement statement = connection.prepareStatement(sql.toString())) {
          bind(statement, pageParams);
          try (ResultSet rs = statement.executeQuery()) {
            while (rs.next()) rows.add(transactionRow(rs));
          }
        }
        return Map.of("data", rows, "total", total);
      }
    }

    Optional<Map<String, Object>> getTransaction(int id) throws SQLException {
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement("select * from transactions where id = ?")) {
        statement.setInt(1, id);
        try (ResultSet rs = statement.executeQuery()) {
          return rs.next() ? Optional.of(transactionRow(rs)) : Optional.empty();
        }
      }
    }

    Map<String, Object> createTransaction(Map<String, Object> body) throws SQLException {
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement(
          "insert into transactions (amount, description, date, type, categoryId, payee, status) values (?, ?, ?, ?, ?, ?, ?)",
          Statement.RETURN_GENERATED_KEYS)) {
        statement.setBigDecimal(1, BigDecimal.valueOf(requiredDouble(body, "amount")));
        statement.setString(2, requiredString(body, "description"));
        statement.setDate(3, java.sql.Date.valueOf(parseDate(body.get("date"))));
        statement.setString(4, requiredString(body, "type"));
        statement.setInt(5, requiredInt(body, "categoryId"));
        statement.setString(6, optionalString(body, "payee", null));
        statement.setString(7, optionalString(body, "status", "completed"));
        statement.executeUpdate();
        return getTransaction(generatedId(statement)).orElseThrow();
      }
    }

    Optional<Map<String, Object>> updateTransaction(int id, Map<String, Object> body) throws SQLException {
      Optional<Map<String, Object>> existing = getTransaction(id);
      if (existing.isEmpty()) return Optional.empty();
      Map<String, Object> merged = new LinkedHashMap<>(existing.get());
      merged.putAll(body);
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement(
          "update transactions set amount = ?, description = ?, date = ?, type = ?, categoryId = ?, payee = ?, status = ? where id = ?")) {
        statement.setBigDecimal(1, BigDecimal.valueOf(requiredDouble(merged, "amount")));
        statement.setString(2, requiredString(merged, "description"));
        statement.setDate(3, java.sql.Date.valueOf(parseDate(merged.get("date"))));
        statement.setString(4, requiredString(merged, "type"));
        statement.setInt(5, requiredInt(merged, "categoryId"));
        statement.setString(6, optionalString(merged, "payee", null));
        statement.setString(7, optionalString(merged, "status", "completed"));
        statement.setInt(8, id);
        statement.executeUpdate();
      }
      return getTransaction(id);
    }

    boolean deleteTransaction(int id) throws SQLException {
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement("delete from transactions where id = ?")) {
        statement.setInt(1, id);
        return statement.executeUpdate() > 0;
      }
    }

    List<Map<String, Object>> getBudgets() throws SQLException {
      try (Connection connection = connect();
           PreparedStatement statement = connection.prepareStatement("select * from budgets order by id desc");
           ResultSet rs = statement.executeQuery()) {
        List<Map<String, Object>> rows = new ArrayList<>();
        while (rs.next()) rows.add(budgetRow(rs));
        return rows;
      }
    }

    Optional<Map<String, Object>> getBudget(int id) throws SQLException {
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement("select * from budgets where id = ?")) {
        statement.setInt(1, id);
        try (ResultSet rs = statement.executeQuery()) {
          return rs.next() ? Optional.of(budgetRow(rs)) : Optional.empty();
        }
      }
    }

    Map<String, Object> createBudget(Map<String, Object> body) throws SQLException {
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement(
          "insert into budgets (categoryId, amount, period, startDate, endDate) values (?, ?, ?, ?, ?)",
          Statement.RETURN_GENERATED_KEYS)) {
        statement.setInt(1, requiredInt(body, "categoryId"));
        statement.setBigDecimal(2, BigDecimal.valueOf(requiredDouble(body, "amount")));
        statement.setString(3, optionalString(body, "period", "monthly"));
        statement.setDate(4, java.sql.Date.valueOf(parseDate(body.get("startDate"))));
        statement.setDate(5, java.sql.Date.valueOf(parseDate(body.get("endDate"))));
        statement.executeUpdate();
        return getBudget(generatedId(statement)).orElseThrow();
      }
    }

    Optional<Map<String, Object>> updateBudget(int id, Map<String, Object> body) throws SQLException {
      Optional<Map<String, Object>> existing = getBudget(id);
      if (existing.isEmpty()) return Optional.empty();
      Map<String, Object> merged = new LinkedHashMap<>(existing.get());
      merged.putAll(body);
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement(
          "update budgets set categoryId = ?, amount = ?, period = ?, startDate = ?, endDate = ? where id = ?")) {
        statement.setInt(1, requiredInt(merged, "categoryId"));
        statement.setBigDecimal(2, BigDecimal.valueOf(requiredDouble(merged, "amount")));
        statement.setString(3, optionalString(merged, "period", "monthly"));
        statement.setDate(4, java.sql.Date.valueOf(parseDate(merged.get("startDate"))));
        statement.setDate(5, java.sql.Date.valueOf(parseDate(merged.get("endDate"))));
        statement.setInt(6, id);
        statement.executeUpdate();
      }
      return getBudget(id);
    }

    boolean deleteBudget(int id) throws SQLException {
      try (Connection connection = connect(); PreparedStatement statement = connection.prepareStatement("delete from budgets where id = ?")) {
        statement.setInt(1, id);
        return statement.executeUpdate() > 0;
      }
    }

    Map<String, Object> getSummary(LocalDate startDate, LocalDate endDate) throws SQLException {
      double totalIncome = 0;
      double totalExpense = 0;
      List<Map<String, Object>> breakdown = new ArrayList<>();
      try (Connection connection = connect()) {
        try (PreparedStatement statement = connection.prepareStatement("""
            select type, coalesce(sum(amount), 0) total
            from transactions
            where date between ? and ?
            group by type
            """)) {
          statement.setDate(1, java.sql.Date.valueOf(startDate));
          statement.setDate(2, java.sql.Date.valueOf(endDate));
          try (ResultSet rs = statement.executeQuery()) {
            while (rs.next()) {
              if (rs.getString("type").equals("income")) totalIncome = rs.getDouble("total");
              if (rs.getString("type").equals("expense")) totalExpense = rs.getDouble("total");
            }
          }
        }
        try (PreparedStatement statement = connection.prepareStatement("""
            select c.id categoryId, c.name categoryName, coalesce(sum(t.amount), 0) amount
            from transactions t
            join categories c on c.id = t.categoryId
            where t.type = 'expense' and t.date between ? and ?
            group by c.id, c.name
            order by amount desc
            """)) {
          statement.setDate(1, java.sql.Date.valueOf(startDate));
          statement.setDate(2, java.sql.Date.valueOf(endDate));
          try (ResultSet rs = statement.executeQuery()) {
            while (rs.next()) {
              breakdown.add(Map.of(
                  "categoryId", rs.getInt("categoryId"),
                  "categoryName", rs.getString("categoryName"),
                  "amount", rs.getDouble("amount")
              ));
            }
          }
        }
      }
      return Map.of(
          "totalIncome", totalIncome,
          "totalExpense", totalExpense,
          "balance", totalIncome - totalExpense,
          "categoryBreakdown", breakdown
      );
    }

    private void bind(PreparedStatement statement, List<Object> params) throws SQLException {
      for (int i = 0; i < params.size(); i++) statement.setObject(i + 1, params.get(i));
    }

    private int generatedId(PreparedStatement statement) throws SQLException {
      try (ResultSet keys = statement.getGeneratedKeys()) {
        if (keys.next()) return keys.getInt(1);
      }
      throw new SQLException("No generated id returned");
    }

    private Map<String, Object> categoryRow(ResultSet rs) throws SQLException {
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("id", rs.getInt("id"));
      row.put("name", rs.getString("name"));
      row.put("type", rs.getString("type"));
      row.put("icon", rs.getString("icon"));
      row.put("color", rs.getString("color"));
      return row;
    }

    private Map<String, Object> transactionRow(ResultSet rs) throws SQLException {
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("id", rs.getInt("id"));
      row.put("amount", rs.getDouble("amount"));
      row.put("description", rs.getString("description"));
      row.put("date", rs.getDate("date").toLocalDate().toString());
      row.put("type", rs.getString("type"));
      row.put("categoryId", rs.getInt("categoryId"));
      row.put("payee", rs.getString("payee"));
      row.put("status", rs.getString("status"));
      return row;
    }

    private Map<String, Object> budgetRow(ResultSet rs) throws SQLException {
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("id", rs.getInt("id"));
      row.put("categoryId", rs.getInt("categoryId"));
      row.put("amount", rs.getDouble("amount"));
      row.put("period", rs.getString("period"));
      row.put("startDate", rs.getDate("startDate").toLocalDate().toString());
      row.put("endDate", rs.getDate("endDate").toLocalDate().toString());
      return row;
    }
  }

  static class Json {
    static Object parse(String json) {
      return new Parser(json).parse();
    }

    static String stringify(Object value) {
      if (value == null) return "null";
      if (value instanceof String s) return quote(s);
      if (value instanceof Number || value instanceof Boolean) return String.valueOf(value);
      if (value instanceof Map<?, ?> map) {
        List<String> parts = new ArrayList<>();
        for (Map.Entry<?, ?> entry : map.entrySet()) {
          parts.add(quote(String.valueOf(entry.getKey())) + ":" + stringify(entry.getValue()));
        }
        return "{" + String.join(",", parts) + "}";
      }
      if (value instanceof Iterable<?> iterable) {
        List<String> parts = new ArrayList<>();
        for (Object item : iterable) parts.add(stringify(item));
        return "[" + String.join(",", parts) + "]";
      }
      return quote(String.valueOf(value));
    }

    private static String quote(String value) {
      StringBuilder out = new StringBuilder("\"");
      for (char c : value.toCharArray()) {
        switch (c) {
          case '"' -> out.append("\\\"");
          case '\\' -> out.append("\\\\");
          case '\n' -> out.append("\\n");
          case '\r' -> out.append("\\r");
          case '\t' -> out.append("\\t");
          default -> out.append(c);
        }
      }
      return out.append("\"").toString();
    }

    static class Parser {
      private final String text;
      private int index = 0;

      Parser(String text) {
        this.text = text == null ? "" : text;
      }

      Object parse() {
        skip();
        Object value = value();
        skip();
        return value;
      }

      private Object value() {
        skip();
        if (peek('{')) return object();
        if (peek('[')) return array();
        if (peek('"')) return string();
        if (match("true")) return true;
        if (match("false")) return false;
        if (match("null")) return null;
        return number();
      }

      private Map<String, Object> object() {
        expect('{');
        Map<String, Object> map = new LinkedHashMap<>();
        skip();
        if (peek('}')) {
          index++;
          return map;
        }
        while (true) {
          String key = string();
          skip();
          expect(':');
          map.put(key, value());
          skip();
          if (peek('}')) {
            index++;
            return map;
          }
          expect(',');
        }
      }

      private List<Object> array() {
        expect('[');
        List<Object> list = new ArrayList<>();
        skip();
        if (peek(']')) {
          index++;
          return list;
        }
        while (true) {
          list.add(value());
          skip();
          if (peek(']')) {
            index++;
            return list;
          }
          expect(',');
        }
      }

      private String string() {
        expect('"');
        StringBuilder out = new StringBuilder();
        while (index < text.length()) {
          char c = text.charAt(index++);
          if (c == '"') return out.toString();
          if (c == '\\') {
            char escaped = text.charAt(index++);
            switch (escaped) {
              case '"' -> out.append('"');
              case '\\' -> out.append('\\');
              case '/' -> out.append('/');
              case 'b' -> out.append('\b');
              case 'f' -> out.append('\f');
              case 'n' -> out.append('\n');
              case 'r' -> out.append('\r');
              case 't' -> out.append('\t');
              case 'u' -> {
                String hex = text.substring(index, index + 4);
                out.append((char) Integer.parseInt(hex, 16));
                index += 4;
              }
              default -> throw new BadRequest("Invalid JSON escape");
            }
          } else {
            out.append(c);
          }
        }
        throw new BadRequest("Unterminated JSON string");
      }

      private Number number() {
        int start = index;
        if (peek('-')) index++;
        while (index < text.length() && Character.isDigit(text.charAt(index))) index++;
        if (peek('.')) {
          index++;
          while (index < text.length() && Character.isDigit(text.charAt(index))) index++;
        }
        if (peek('e') || peek('E')) {
          index++;
          if (peek('+') || peek('-')) index++;
          while (index < text.length() && Character.isDigit(text.charAt(index))) index++;
        }
        String raw = text.substring(start, index);
        if (raw.isBlank()) throw new BadRequest("Invalid JSON");
        return raw.contains(".") || raw.contains("e") || raw.contains("E") ? Double.parseDouble(raw) : Long.parseLong(raw);
      }

      private boolean match(String value) {
        if (text.startsWith(value, index)) {
          index += value.length();
          return true;
        }
        return false;
      }

      private void expect(char c) {
        skip();
        if (!peek(c)) throw new BadRequest("Invalid JSON");
        index++;
      }

      private boolean peek(char c) {
        return index < text.length() && text.charAt(index) == c;
      }

      private void skip() {
        while (index < text.length() && Character.isWhitespace(text.charAt(index))) index++;
      }
    }
  }

  static class BadRequest extends RuntimeException {
    BadRequest(String message) {
      super(message);
    }
  }

  static class NotFound extends RuntimeException {
    NotFound(String message) {
      super(message);
    }
  }
}
