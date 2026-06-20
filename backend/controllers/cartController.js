import cartModel from "../models/cartModel.js";

/* ---------------- ADD TO CART ---------------- */

export async function addToCart(req, res) {
  try {
    const userId = req.user?._id;
    if (!userId)
      return res.status(401).json({ success: false, message: "Unauthorized" });

    const { productId, quantity, name, img, price, description } = req.body;

    // ✅ FIX: Validate all required fields with clear error messages
    if (!productId)
      return res.status(400).json({ success: false, message: "productId is required." });
    if (!name)
      return res.status(400).json({ success: false, message: "name is required." });
    if (!img)
      return res.status(400).json({ success: false, message: "img is required." });
    if (!price && price !== 0)
      return res.status(400).json({ success: false, message: "price is required." });

    // ✅ FIX: Default quantity to 1 if not provided or invalid
    const qty = Number(quantity) > 0 ? Number(quantity) : 1;

    const itemPayload = {
      productId: String(productId),
      name,
      img,
      price: Number(price),
      qty,
      description: description || "",
    };

    let cart = await cartModel.findOne({ user: userId });

    if (!cart) {
      cart = await cartModel.create({ user: userId, items: [itemPayload] });
    } else {
      const idx = cart.items.findIndex(
        (it) => String(it.productId) === String(productId)
      );
      if (idx > -1) {
        cart.items[idx].qty = (Number(cart.items[idx].qty) || 0) + qty;
      } else {
        cart.items.push(itemPayload);
      }
      await cart.save();
    }

    return res.status(200).json({ success: true, message: "Item added to cart", cart });
  } catch (error) {
    console.error("addToCart error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error adding to cart", error: error.message });
  }
}

/* ---------------- GET CART ---------------- */

export async function getCart(req, res) {
  try {
    const userId = req.user?._id;
    if (!userId)
      return res.status(401).json({ success: false, message: "Unauthorized" });

    const cart = await cartModel.findOne({ user: userId });

    if (!cart || !cart.items.length) {
      return res.status(200).json({
        success: true,
        cart: { items: [] },
        summary: { totalAmount: 0, tax: 0, shipping: 0, finalAmount: 0 },
      });
    }

    const totalAmount = cart.items.reduce((sum, it) => {
      const p = Number(it.price);
      const q = Number(it.qty) || 0;
      return sum + (Number.isFinite(p) ? p : 0) * q;
    }, 0);

    const taxRate = 0.08;
    const shipping = 0;
    const tax = parseFloat((totalAmount * taxRate).toFixed(2));
    const finalAmount = parseFloat((totalAmount + tax + shipping).toFixed(2));

    return res.status(200).json({
      success: true,
      cart,
      summary: { totalAmount, tax, shipping, finalAmount },
    });
  } catch (error) {
    console.error("getCart error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error retrieving cart", error: error.message });
  }
}

/* ---------------- UPDATE CART ITEM ---------------- */

export async function updateCartItem(req, res) {
  try {
    const userId = req.user?._id;
    if (!userId)
      return res.status(401).json({ success: false, message: "Unauthorized" });

    const { productId, quantity } = req.body;

    if (!productId)
      return res.status(400).json({ success: false, message: "productId is required." });

    // ✅ FIX: Allow quantity = 0 (means remove the item)
    if (quantity === undefined || quantity === null || isNaN(Number(quantity)))
      return res.status(400).json({ success: false, message: "Valid quantity is required." });

    const qty = Number(quantity);

    const cart = await cartModel.findOne({ user: userId });

    // ✅ FIX: If cart doesn't exist and quantity > 0, return a helpful error
    if (!cart)
      return res.status(404).json({ success: false, message: "Cart not found." });

    const idx = cart.items.findIndex(
      (it) => String(it.productId) === String(productId)
    );

    // ✅ FIX: If item not found, return 404 with clear message
    if (idx === -1)
      return res
        .status(404)
        .json({ success: false, message: "Item not found in cart." });

    if (qty <= 0) {
      // ✅ Remove item if quantity is 0 or less
      cart.items.splice(idx, 1);
    } else {
      cart.items[idx].qty = qty;
    }

    await cart.save();
    return res.status(200).json({ success: true, message: "Cart updated", cart });
  } catch (error) {
    console.error("updateCartItem error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error updating item", error: error.message });
  }
}

/* ---------------- REMOVE CART ITEM ---------------- */

export async function removeCartItem(req, res) {
  try {
    const userId = req.user?._id;
    if (!userId)
      return res.status(401).json({ success: false, message: "Unauthorized" });

    const { productId } = req.params;
    if (!productId)
      return res.status(400).json({ success: false, message: "productId is required." });

    const cart = await cartModel.findOne({ user: userId });

    // ✅ FIX: If cart not found, treat as already removed — return success
    if (!cart)
      return res.status(200).json({ success: true, message: "Cart already empty", cart: { items: [] } });

    cart.items = cart.items.filter(
      (it) => String(it.productId) !== String(productId)
    );
    await cart.save();

    return res.status(200).json({ success: true, message: "Item removed", cart });
  } catch (error) {
    console.error("removeCartItem error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error removing item", error: error.message });
  }
}

/* ---------------- CLEAR CART ---------------- */

export const clearUserCart = async (req, res) => {
  try {
    const userId = req.user?._id;
    if (!userId)
      return res.status(401).json({ success: false, message: "Unauthorized" });

    const cart = await cartModel.findOne({ user: userId });

    if (!cart)
      return res.status(200).json({
        success: true,
        message: "Cart already empty",
        cart: { items: [] },
      });

    cart.items = [];
    await cart.save();

    return res
      .status(200)
      .json({ success: true, message: "Cart cleared successfully", cart });
  } catch (error) {
    console.error("clearUserCart error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error clearing cart", error: error.message });
  }
};