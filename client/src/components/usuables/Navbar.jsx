import React from "react";
import { Link, useLocation } from "react-router-dom";

const Navbar = () => {
    const location = useLocation();
    const currentPath = location.pathname;

    const navLinks = [
        { name: "Product", to: "/product", isActive: currentPath === "/" || currentPath === "/home" },
        { name: "Resources", to: "/resources", isActive: currentPath === "/resources" },
        { name: "Audience", to: "/audience", isActive: currentPath === "/audience"},
        { name: "Services", to: "/services", isActive: currentPath === "/services" },
        { name: "Community", to: "/community", isActive: currentPath === "/community" },
        { name: "Contact", to: "/contact", isActive: currentPath === "/contact" },

    ];

    const handleNavClick = (e, link) => {
        if (link.name === "Projects") {
            if (currentPath === "/home") {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent("open-projects"));
            }
        }
        if (link.name === "Research") {
            if (currentPath === "/home") {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent("open-projects"));
                setTimeout(() => {
                    const rEl = document.getElementById("research");
                    if (rEl) {
                        rEl.scrollIntoView({ behavior: "smooth" });
                    }
                }, 250);
            }
        }
        if (link.name === "Certifications") {
            if (currentPath === "/home") {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent("open-projects"));
                setTimeout(() => {
                    const cEl = document.getElementById("certifications");
                    if (cEl) {
                        cEl.scrollIntoView({ behavior: "smooth" });
                    }
                }, 250);
            }
        }
        if (link.name === "Expertise" || link.name === "Contact") {
            if (currentPath === "/home") {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent("open-projects"));
                setTimeout(() => {
                    const eEl = document.getElementById("expertise");
                    if (eEl) {
                        eEl.scrollIntoView({ behavior: "smooth" });
                    }
                }, 250);
            }
        }
    };

    return (
        <nav className="fixed top-0 left-0 right-0 z-100 backdrop-blur-lg bg-[#0C0C0C]/85 border-b border-[#252525]">
            <div className="px-10 py-4 flex justify-between items-center">
                <div>
                    <Link
                        to="/home"
                        className="flex items-center gap-3 text-2xl font-bold text-white"
                        style={{ fontFamily: "'Outfit', sans-serif" }}
                    >
                        Rapport-AI
                    </Link>
                </div>

                <div className="hidden md:flex items-center font-medium md:text-sm commmon">
                    {navLinks.map((link) => (
                        <Link
                            key={link.name}
                            to={
                                link.name === "Projects"
                                    ? "/home#projects"
                                    : link.name === "Research"
                                    ? "/home#research"
                                    : link.name === "Certifications"
                                    ? "/home#certifications"
                                    : link.name === "Expertise" || link.name === "Contact"
                                    ? "/home#expertise"
                                    : link.to
                            }
                            onClick={(e) => handleNavClick(e, link)}
                            className={`py-2 px-4 rounded-3xl transition ${
                                link.isActive
                                    ? "text-white"
                                    : "text-[#9D9E9E] hover:text-white"
                            }`}
                        >
                            {link.name}
                        </Link>
                    ))}
                </div>

                <div className="flex items-center gap-5 md:text-sm commmon">
                    <Link
                        to="/login"
                        onClick={(e) => handleNavClick(e, { name: "Contact" })}
                        className="px-4 py-2 rounded-lg text-[#9D9E9E] font-medium transition active:scale-[0.98]"
                    >
                        Log In
                    </Link>
                    <Link
                        to="/register"
                        onClick={(e) => handleNavClick(e, { name: "Contact" })}
                        className="px-4 py-2 rounded-lg bg-white text-black font-medium transition active:scale-[0.98]"
                    >
                        Sign Up
                    </Link>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
