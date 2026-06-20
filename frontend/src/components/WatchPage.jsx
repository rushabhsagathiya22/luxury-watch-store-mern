// src/components/WatchPage.jsx

import React, { useState, useMemo, useEffect } from "react";
import { Grid, User, Users, ShoppingCart, Minus, Plus } from "lucide-react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { useCart } from "../CartContext";
import { WATCHES as DUMMY_WATCHES, FILTERS as RAW_FILTERS } from "../assets/dummywdata";
import { watchPageStyles } from "../assets/dummyStyles";

const ICON_MAP = { Grid, User, Users };

const FILTERS =
  RAW_FILTERS?.length > 0
    ? RAW_FILTERS.map((f) => ({ ...f, icon: ICON_MAP[f.iconName] || Grid }))
    : [
        { key: "all", label: "All", icon: Grid },
        { key: "men", label: "Men", icon: User },
        { key: "women", label: "Women", icon: Users },
      ];

const API_BASE = "http://localhost:4000";

/* ---------- MAP SERVER/DUMMY DATA TO UI FORMAT ---------- */

const mapToUI = (item) => ({
  id: String(item._id || item.id || Math.random().toString(36).slice(2)),
  name: item.name || "Watch",
  price: Number(item.price) || 0,
  desc: item.description || item.desc || "",
  // ✅ FIX: images are in Vite public folder — use path as-is, no localhost:4000 prefix
  img: item.img || item.image || "",
  gender:
    String(item.gender || item.category || "")
      .toLowerCase()
      .replace("male", "men")
      .replace("female", "women") || "unisex",
});

/* ------------------------------------------------------- */

export default function WatchPage() {
  const [filter, setFilter] = useState("all");
  const [watches, setWatches] = useState([]);
  const [loading, setLoading] = useState(true);

  const { cart, addItem, increment, decrement, removeItem } = useCart();

  /* ---------- FETCH WATCHES ---------- */

  useEffect(() => {
    let mounted = true;

    const fetchWatches = async () => {
      try {
        setLoading(true);
        const resp = await axios.get(`${API_BASE}/api/watches?limit=10000`);
        const data = resp.data;

        const items =
          data?.data ||
          data?.items ||
          data?.watches ||
          (Array.isArray(data) ? data : null);

        if (mounted) {
          if (Array.isArray(items) && items.length > 0) {
            // ✅ Server has watches — use them
            setWatches(items.map(mapToUI));
          } else {
            // ✅ No server data — silently fall back to dummy watches (no toast spam)
            setWatches(DUMMY_WATCHES.map(mapToUI));
          }
        }
      } catch (err) {
        console.warn("Watches API not available, using local data.");
        if (mounted) {
          // ✅ FIX: Don't show error toast — just silently use dummy data
          setWatches(Array.isArray(DUMMY_WATCHES) ? DUMMY_WATCHES.map(mapToUI) : []);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchWatches();
    return () => { mounted = false; };
  }, []);

  /* ---------- CART QTY ---------- */

  const getQty = (id) => {
    const items = Array.isArray(cart) ? cart : [];
    const match = items.find(
      (c) => String(c.productId || c.id || c._id) === String(id)
    );
    return Number(match?.quantity ?? match?.qty ?? 0);
  };

  /* ---------- FILTER ---------- */

  const filtered = useMemo(() => {
    if (filter === "all") return watches;
    return watches.filter((w) => w.gender === filter);
  }, [filter, watches]);

  /* ---------- UI ---------- */

  return (
    <div className={watchPageStyles?.container || ""}>
      <ToastContainer />

      <div className={watchPageStyles?.headerContainer || ""}>
        <div>
          <h1 className={watchPageStyles?.headerTitle || ""}>
            Timepieces{" "}
            <span className={watchPageStyles?.titleAccent || ""}>Curated</span>
          </h1>
          <p className={watchPageStyles?.headerDescription || ""}>
            Explore our luxury watch collection.
          </p>
        </div>

        <div className={watchPageStyles?.filterContainer || ""}>
          {FILTERS.map((f) => {
            const Icon = f.icon;
            const active = filter === f.key;
            return (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`${watchPageStyles?.filterButtonBase || ""} ${
                  active
                    ? watchPageStyles?.filterButtonActive
                    : watchPageStyles?.filterButtonInactive
                }`}
              >
                <Icon className={watchPageStyles?.filterIcon || ""} />
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className={watchPageStyles?.loadingText || ""}>Loading watches...</div>
      ) : filtered.length === 0 ? (
        <div className={watchPageStyles?.noWatchesText || ""}>No watches found.</div>
      ) : (
        <div className={watchPageStyles?.grid || ""}>
          {filtered.map((w) => {
            const qty = getQty(w.id);

            return (
              <div key={w.id} className={watchPageStyles?.card || ""}>
                <div className={watchPageStyles?.imageContainer || ""}>
                  <img
                    src={w.img}
                    alt={w.name}
                    className={watchPageStyles?.image || ""}
                    draggable={false}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src =
                        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='300'%3E%3Crect width='100%25' height='100%25' fill='%23f1f5f9'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-family='Arial' font-size='14'%3ENo Image%3C/text%3E%3C/svg%3E";
                    }}
                  />

                  <div className={watchPageStyles?.cartControlsContainer || ""}>
                    {qty > 0 ? (
                      <div className={watchPageStyles?.cartQuantityControls || ""}>
                        <button
                          onClick={() => qty > 1 ? decrement(w.id) : removeItem(w.id)}
                          className={watchPageStyles?.quantityButton || ""}
                        >
                          <Minus className={watchPageStyles?.quantityIcon || ""} />
                        </button>
                        <div className={watchPageStyles?.cartQuantity || ""}>{qty}</div>
                        <button
                          onClick={() => increment(w.id)}
                          className={watchPageStyles?.quantityButton || ""}
                        >
                          <Plus className={watchPageStyles?.quantityIcon || ""} />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() =>
                          addItem({
                            id: w.id,
                            name: w.name,
                            price: w.price,
                            img: w.img,
                            description: w.desc ?? "",
                          })
                        }
                        className={watchPageStyles?.addToCartButton || ""}
                      >
                        <ShoppingCart className={watchPageStyles?.addToCartIcon || ""} />
                        Add
                      </button>
                    )}
                  </div>
                </div>

                <div className={watchPageStyles?.productInfo || ""}>
                  <h3 className={watchPageStyles?.productName || ""}>{w.name}</h3>
                  <p className={watchPageStyles?.productDescription || ""}>{w.desc}</p>
                  <div className={watchPageStyles?.productPrice || ""}>
                    ₹{Number(w.price).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}