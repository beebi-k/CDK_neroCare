import { Outlet } from "react-router-dom";
import Navbar from "../components/common/Navbar";
import Footer from "../components/common/Footer";
import PageTransition from "../components/common/PageTransition";

export default function PublicLayout() {
  return (
    <div className="bg-paper flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1"><PageTransition><Outlet /></PageTransition></main>
      <Footer />
    </div>
  );
}
