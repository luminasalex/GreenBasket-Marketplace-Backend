import "./mongoose";
import app from "./app";

const port = process.env.PORT || 5000;

app.listen(port, () => {
  console.log(`🚀 GreenBasket Backend running at http://localhost:${port}`);
  console.log(`📅 Environment: ${process.env.NODE_ENV || "development"}`);
});