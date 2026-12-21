import { createRoot } from "react-dom/client";
import Admin from "./admin/Admin.tsx";
import Gallery from "./gallery/Gallery.tsx";
import "./styles/index.css";

// The admin page is hidden and unlinked. Visit /admin directly.
const path = window.location.pathname.replace(/\/+$/, "");
const Page = path === "/admin" ? Admin : Gallery;

createRoot(document.getElementById("root")!).render(<Page />);
