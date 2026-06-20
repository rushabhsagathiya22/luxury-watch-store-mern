// Navbar.jsx
import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Clock, BaggageClaim, User, Menu, X } from "lucide-react";
import { useCart } from "../CartContext";
import { navbarStyles } from "../assets/dummyStyles";

const navItems = [
  { name: "Home", href: "/" },
  { name: "Watches", href: "/watches" },
  { name: "Contact", href: "/contact" },
  { name: "My Orders", href: "/my-orders" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const [active, setActive] = useState(location.pathname || "/");
  const { totalItems, clearCart, reloadCart } = useCart();

  /* 🔥 FIXED LOGIN CHECK (supports sessionStorage too) */
  const checkLogin = () => {
    return (
      localStorage.getItem("isLoggedIn") === "true" ||
      !!localStorage.getItem("authToken") ||
      !!sessionStorage.getItem("authToken")
    );
  };

  const [loggedIn, setLoggedIn] = useState(checkLogin());

  useEffect(() => setActive(location.pathname || "/"), [location]);

  /* 🔥 Detect login changes */
  useEffect(() => {
    const onStorage = () => {
      setLoggedIn(checkLogin());
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  /* 🔥 FIX: Only load cart if token exists */
  useEffect(() => {
    try {
      const token =
        localStorage.getItem("authToken") ||
        sessionStorage.getItem("authToken");

      if (token) {
        reloadCart();
      }
    } catch (e) {
      console.warn("Cart reload skipped");
    }
  }, [loggedIn]);

  const handleNavClick = (href) => {
    setActive(href);
    setOpen(false);
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem("isLoggedIn");
      localStorage.removeItem("authToken");
      localStorage.removeItem("authtoken");
      localStorage.removeItem("user");
      localStorage.removeItem("cart");
      localStorage.removeItem("cartItems");

      sessionStorage.removeItem("authToken");
      sessionStorage.removeItem("user");
    } catch (e) {}

    try {
      clearCart && clearCart();
    } catch (e) {}

    setLoggedIn(false);
    setOpen(false);
    navigate("/");
  };

  return (
    <header className={navbarStyles.header}>
      <nav className={navbarStyles.nav} role="navigation" aria-label="Main">
        <div className={navbarStyles.container}>
          <div className={navbarStyles.brandContainer}>
            <div className={navbarStyles.logoContainer}>
              <Clock className={navbarStyles.logoIcon} />
            </div>

            <Link
              to="/"
              onClick={() => handleNavClick("/")}
              className={navbarStyles.logoLink}
            >
              <span
                className={navbarStyles.logoText}
                style={navbarStyles.logoTextStyle}
              >
                ChronoElite
              </span>
            </Link>
          </div>

          <div className={navbarStyles.desktopNav}>
            {navItems.map((item) => {
              const isActive = active === item.href;

              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => handleNavClick(item.href)}
                  className={`${navbarStyles.navItemBase} ${
                    isActive
                      ? navbarStyles.navItemActive
                      : navbarStyles.navItemInactive
                  }`}
                >
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>

          <div className={navbarStyles.rightActions}>
            <Link to="/cart" className={navbarStyles.cartLink}>
              <BaggageClaim className={navbarStyles.cartIcon} />

              {totalItems > 0 && (
                <span className={navbarStyles.cartBadge}>
                  {totalItems}
                </span>
              )}
            </Link>

            {!loggedIn ? (
              <Link to="/login" className={navbarStyles.accountLink}>
                <User className={navbarStyles.accountIcon} />
                <span className={navbarStyles.accountText}>Account</span>
              </Link>
            ) : (
              <button
                onClick={handleLogout}
                className={navbarStyles.accountLink}
              >
                <User className={navbarStyles.accountIcon} />
                <span className={navbarStyles.accountText}>Logout</span>
              </button>
            )}

            <div className={navbarStyles.mobileMenuButton}>
              <button
                onClick={() => setOpen(!open)}
                className={navbarStyles.menuButton}
              >
                {open ? (
                  <X className={navbarStyles.menuIcon} />
                ) : (
                  <Menu className={navbarStyles.menuIcon} />
                )}
              </button>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}