import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";
import "./lists.css";
import "./pipeline.css";
import "./login.css";

createRoot(document.getElementById("root")!).render(<App />);
