import React, { useEffect } from 'react';
import { brandPageStyles } from '../assets/dummyStyles';
import { useNavigate, useParams } from 'react-router-dom';
import watchesData from '../assets/Categoriesdata';
import { useCart } from "../CartContext";
import { ArrowLeft, Minus, Plus } from 'lucide-react';

const BrandPage = () => {
  const { brandName } = useParams();
  const navigate = useNavigate();
  const brandWatches = watchesData[brandName?.toLowerCase()] || [];
  const { addItem, cart, increment, decrement } = useCart();

  // scroll to top on load
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, []);

  // ✅ FIX 1: Compare as strings since cart stores id as String
  const findInCart = (id) => cart.find((p) => String(p.id) === String(id));

  if (!brandWatches.length) {
    return (
      <div className={brandPageStyles.container}>
        <div className={brandPageStyles.notFoundCard}>
          <h2 className={brandPageStyles.notFoundTitle}>
            No watches found
          </h2>
          <p className={brandPageStyles.notFoundText}>
            This brand has no watches listed in our collection yet.
          </p>
          <button
            onClick={() => navigate(-1)}
            className={brandPageStyles.goBackButton}
          >
            <ArrowLeft size={18} />
            Go back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={brandPageStyles.mainContainer}>
      <div className="max-w-7xl mx-auto relative">

        {/* Header */}
        <div className={brandPageStyles.headerContainer}>
          <div className={brandPageStyles.backButtonContainer}>
            <button
              className={brandPageStyles.backButton}
              onClick={() => navigate(-1)}
            >
              <div className={brandPageStyles.backIcon}>
                <ArrowLeft size={20} />
              </div>
              <span className={brandPageStyles.backText}>Back</span>
            </button>
          </div>

          <div className={brandPageStyles.titleContainer}>
            <h1 className={brandPageStyles.title}>
              {brandName} Collections
            </h1>
          </div>
        </div>

        {/* Watches Grid */}
        <div className={brandPageStyles.grid}>
          {brandWatches.map((watch) => {
            const inCart = findInCart(watch.id);

            return (
              <div key={watch.id} className={brandPageStyles.card}>

                {/* Image */}
                <div className={brandPageStyles.imageContainer}>
                  {/* ✅ FIX 2: Use watch.img not watch.image */}
                  <img
                    src={watch.img}
                    alt={watch.name}
                    className={brandPageStyles.image}
                  />
                </div>

                {/* Details */}
                <div className={brandPageStyles.detailsContainer}>
                  <h2 className={brandPageStyles.watchName}>
                    {watch.name}
                  </h2>

                  <p className={brandPageStyles.watchDesc}>
                    {watch.desc}
                  </p>

                  <div className={brandPageStyles.priceAndControls}>
                    <p className={brandPageStyles.price}>
                      {watch.price}
                    </p>

                    {/* Quantity OR Add Button */}
                    {inCart ? (
                      <div className={brandPageStyles.quantityContainer}>
                        <button
                          onClick={() => decrement(String(watch.id))}
                          className={brandPageStyles.quantityButton}
                        >
                          <Minus size={16} />
                        </button>

                        {/* ✅ FIX 3: Cart stores quantity not qty */}
                        <div className={brandPageStyles.quantityCount}>
                          {inCart.quantity}
                        </div>

                        <button
                          onClick={() => increment(String(watch.id))}
                          className={brandPageStyles.quantityButton}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() =>
                          addItem({
                            id: String(watch.id),       // ✅ FIX 4: always string
                            name: watch.name,
                            price: watch.price,
                            img: watch.img,             // ✅ FIX 5: was watch.image
                            description: watch.desc ?? "", // ✅ FIX 6: include desc
                          })
                        }
                        className={brandPageStyles.addButton}
                      >
                        Add
                      </button>
                    )}
                  </div>
                </div>

              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
};

export default BrandPage;