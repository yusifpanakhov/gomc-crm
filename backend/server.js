import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

const SECRET = "gomc_secret_key";

/* USERS */
const users = [
  { username: "admin", password: bcrypt.hashSync("123", 10), role: "admin" },
  { username: "sales_1", password: bcrypt.hashSync("123", 10), role: "sales" },
  { username: "sales_2", password: bcrypt.hashSync("123", 10), role: "sales" },
];

/* ROOT */
app.get("/", (req, res) => {
  res.send("CRM Backend OK 🚀");
});

/* DB */
let sales = [];

/* LOGIN */
app.post("/login", (req, res) => {
  const { username, password } = req.body;

  const user = users.find((u) => u.username === username);
  if (!user) return res.status(400).json({ message: "User not found" });

  const ok = bcrypt.compareSync(password, user.password);
  if (!ok) return res.status(400).json({ message: "Wrong password" });

  const token = jwt.sign(
    { username: user.username, role: user.role },
    SECRET,
    { expiresIn: "2h" }
  );

  res.json({
    token,
    user: { username: user.username, role: user.role },
  });
});

/* AUTH */
function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: "No token" });

  const token = header.split(" ")[1];

  try {
    req.user = jwt.verify(token, SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
}

/* GET SALES */
app.get("/sales", auth, (req, res) => {
  res.json(sales);
});

/* ADD */
app.post("/add-sale", auth, (req, res) => {
  const { client, product, amount } = req.body;

  const newSale = {
    id: Date.now(),
    seller: req.user.username,
    client,
    product,
    amount: Number(amount),
    stage: "Discovery",
  };

  sales.push(newSale);
  res.json(newSale);
});

/* DELETE */
app.delete("/delete-sale/:id", auth, (req, res) => {
  sales = sales.filter((s) => s.id !== Number(req.params.id));
  res.json({ success: true });
});

/* STAGE */
app.put("/change-stage/:id", auth, (req, res) => {
  const { stage } = req.body;

  sales = sales.map((s) =>
    s.id === Number(req.params.id) ? { ...s, stage } : s
  );

  res.json({ success: true });
});

app.listen(5001, () => {
  console.log("Server running http://localhost:5001");
});