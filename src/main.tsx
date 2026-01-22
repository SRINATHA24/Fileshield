import React from "react";
import { createRoot } from "react-dom/client";
import FileShield from "./FileShield";
import "./styles.css";

const root = createRoot(document.getElementById("root")!);
root.render(<FileShield />);
