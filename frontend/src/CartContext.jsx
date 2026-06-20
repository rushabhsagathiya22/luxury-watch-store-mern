import React, {
  createContext,
  useReducer,
  useContext,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import axios from "axios";

const CartContext = createContext();
const STORAGE_KEY = "cartItems";
const API_BASE = "http://localhost:4000";

// ✅ FIX 1: Consistent token key — change "authToken" to match your login save key
// If your login does localStorage.setItem("token", ...), change this to "token"
const TOKEN_KEY = "authToken";

const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

// ✅ FIX 2: Interceptor now safely handles missing/null token
api.interceptors.request.use(
  (cfg) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token && token !== "null" && token !== "undefined") {
      cfg.headers = cfg.headers || {};
      cfg.headers.Authorization = `Bearer ${token}`;
    }
    return cfg;
  },
  (error) => Promise.reject(error)
);

// ✅ FIX 3: Global 401 handler — clears bad token automatically
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn("CartContext: 401 Unauthorized — clearing token");
      localStorage.removeItem(TOKEN_KEY);
    }
    return Promise.reject(error);
  }
);

/* ---------------- NORMALIZE SERVER ITEM ---------------- */

const normalizeServerItem = (it) => {
  const productId = String(it.productId || it._id || it.id || "");
  return {
    id: productId,
    productId,
    name: it.name || "",
    img: it.img || "",
    price: Number(it.price || 0),
    quantity: Number(it.qty ?? it.quantity ?? 0),
    description: it.description || "",
  };
};

/* ---------------- ACTIONS ---------------- */

const ACTIONS = {
  LOAD_CART: "LOAD_CART",
  ADD_ITEM: "ADD_ITEM",
  UPDATE_ITEM: "UPDATE_ITEM",
  REMOVE_ITEM: "REMOVE_ITEM",
  CLEAR_CART: "CLEAR_CART",
};

/* ---------------- INITIAL STATE ---------------- */

const getInitialState = () => {
  if (typeof window === "undefined") return { items: [] };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];

    const items = Array.isArray(parsed)
      ? parsed.map((it) => ({
          id: String(it.productId || it.id || ""),
          productId: String(it.productId || it.id || ""),
          name: it.name || "",
          img: it.img ?? "",
          price: Number(it.price || 0),
          quantity: Number(it.quantity ?? 0),
          description: it.description ?? "",
        }))
      : [];

    return { items };
  } catch {
    return { items: [] };
  }
};

/* ---------------- REDUCER ---------------- */

const cartReducer = (state, action) => {
  switch (action.type) {
    case ACTIONS.LOAD_CART:
      return {
        ...state,
        items: Array.isArray(action.payload) ? action.payload : [],
      };

    case ACTIONS.ADD_ITEM: {
      const p = action.payload;
      const qty = Number(p.quantity ?? 1);
      const existing = state.items.find((i) => i.id === p.id);

      if (existing) {
        const items = state.items.map((it) =>
          it.id === p.id
            ? { ...it, quantity: Number(it.quantity) + qty }
            : it
        );
        return { ...state, items };
      }

      return { ...state, items: [...state.items, { ...p, quantity: qty }] };
    }

    case ACTIONS.UPDATE_ITEM: {
      const { id, quantity } = action.payload;
      const items = state.items
        .map((it) =>
          it.id === id ? { ...it, quantity: Number(quantity) } : it
        )
        .filter((it) => Number(it.quantity) > 0);
      return { ...state, items };
    }

    case ACTIONS.REMOVE_ITEM:
      return {
        ...state,
        items: state.items.filter((it) => it.id !== action.payload.id),
      };

    case ACTIONS.CLEAR_CART:
      return { ...state, items: [] };

    default:
      return state;
  }
};

/* ---------------- PROVIDER ---------------- */

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, null, getInitialState);

  // ✅ Persist to localStorage whenever cart changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch {}
  }, [state.items]);

  /* ---------------- TOTALS ---------------- */

  const totalItems = useMemo(
    () => state.items.reduce((sum, i) => sum + Number(i.quantity || 0), 0),
    [state.items]
  );

  const totalPrice = useMemo(
    () =>
      state.items.reduce(
        (sum, i) => sum + Number(i.quantity || 0) * Number(i.price || 0),
        0
      ),
    [state.items]
  );

  /* ---------------- FETCH CART ---------------- */

  const fetchCart = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_KEY);

    // ✅ FIX 4: Guard against null/undefined token strings
    if (!token || token === "null" || token === "undefined") {
      console.log("CartContext: No valid token, skipping fetchCart");
      return;
    }

    try {
      const res = await api.get("/api/cart");

      if (res?.data?.success && Array.isArray(res.data.cart?.items)) {
        dispatch({
          type: ACTIONS.LOAD_CART,
          payload: res.data.cart.items.map(normalizeServerItem),
        });
      } else {
        // ✅ FIX 5: Handle unexpected response shape gracefully
        console.warn("CartContext: Unexpected response shape:", res?.data);
      }
    } catch (err) {
      // ✅ FIX 6: Log actual error details instead of swallowing them
      console.warn(
        "CartContext: Failed to fetch cart:",
        err?.response?.data || err?.message
      );
    }
  }, []);

  // ✅ FIX 7: Only fetch if token exists on mount
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token && token !== "null" && token !== "undefined") {
      fetchCart();
    }
  }, [fetchCart]);

  /* ---------------- ADD ITEM ---------------- */

  const dispatchAddLocal = (product) => {
    const pid = String(product.id ?? product.productId ?? "");
    const payload = {
      id: pid,
      productId: pid,
      name: product.name ?? "",
      img: product.img ?? "",
      price: Number(product.price ?? 0),
      quantity: 1,
      description: product.description ?? "",
    };
    dispatch({ type: ACTIONS.ADD_ITEM, payload });
  };

  const addItem = async (product) => {
    const token = localStorage.getItem(TOKEN_KEY);
    const id = String(product.id ?? product.productId ?? "");

    const payload = {
      productId: id,
      quantity: 1,
      name: product.name ?? "",
      img: product.img ?? "",
      price: Number(product.price ?? 0),
      description: product.description ?? "",
    };

    if (token && token !== "null" && token !== "undefined") {
      try {
        const res = await api.post("/api/cart/add", payload);

        if (res?.data?.success && Array.isArray(res.data.cart?.items)) {
          dispatch({
            type: ACTIONS.LOAD_CART,
            payload: res.data.cart.items.map(normalizeServerItem),
          });
          return;
        }
      } catch (err) {
        // ✅ FIX 8: Log error, then fall back to local
        console.warn(
          "CartContext: addItem server failed, using local:",
          err?.response?.data || err?.message
        );
      }
    }

    // Fallback: add locally if no token or server failed
    dispatchAddLocal(product);
  };

  /* ---------------- UPDATE ---------------- */

  const updateCartItem = async ({ id, quantity }) => {
    const token = localStorage.getItem(TOKEN_KEY);
    const qty = Number(quantity);

    if (token && token !== "null" && token !== "undefined") {
      try {
        await api.put("/api/cart/update", { productId: id, quantity: qty });
      } catch (err) {
        console.warn(
          "CartContext: updateCartItem failed:",
          err?.response?.data || err?.message
        );
        // ✅ FIX 9: Still update locally even if server fails
      }
    }

    dispatch({
      type: ACTIONS.UPDATE_ITEM,
      payload: { id, quantity: qty },
    });
  };

  /* ---------------- INCREMENT ---------------- */

  const increment = async (id) => {
    const existing = state.items.find((i) => String(i.id) === String(id));
    const next = existing ? Number(existing.quantity) + 1 : 1;
    return updateCartItem({ id, quantity: next });
  };

  /* ---------------- DECREMENT ---------------- */

  const decrement = async (id) => {
    const existing = state.items.find((i) => String(i.id) === String(id));
    const next = existing ? Number(existing.quantity) - 1 : 0;

    if (next <= 0) {
      return removeItem(id);
    }

    return updateCartItem({ id, quantity: next });
  };

  /* ---------------- REMOVE ---------------- */

  const removeItem = async (id) => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (token && token !== "null" && token !== "undefined") {
      try {
        await api.delete(`/api/cart/remove/${encodeURIComponent(id)}`);
      } catch (err) {
        console.warn(
          "CartContext: removeItem failed:",
          err?.response?.data || err?.message
        );
      }
    }

    dispatch({ type: ACTIONS.REMOVE_ITEM, payload: { id } });
  };

  /* ---------------- CLEAR ---------------- */

  const clearCart = async () => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (token && token !== "null" && token !== "undefined") {
      try {
        await api.delete("/api/cart/clear");
      } catch (err) {
        console.warn(
          "CartContext: clearCart failed:",
          err?.response?.data || err?.message
        );
      }
    }

    dispatch({ type: ACTIONS.CLEAR_CART });
  };

  return (
    <CartContext.Provider
      value={{
        cart: state.items,
        addItem,
        increment,
        decrement,
        removeItem,
        clearCart,
        totalItems,
        totalPrice,
        reloadCart: fetchCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

/* ---------------- HOOK ---------------- */

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
};