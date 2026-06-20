import React, { useEffect, useRef } from "react";
import { bannerHomeStyles } from "../assets/dummyStyles";
import Navbar from "./Navbar";
import video from "../assets/bannervideo.mp4";

const BannerHome = () => {
  const videoRef = useRef(null);

  useEffect(() => {
    const reduceMotion =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion && videoRef.current) {
      videoRef.current.pause();
      videoRef.current.removeAttribute("autoPlay");
    }
  }, []);

  return (
    <div className={bannerHomeStyles.container}>
      
      {/* Navbar */}
      <div className={bannerHomeStyles.navbarWrapper}>
        <Navbar />
      </div>

      {/* Background Video */}
      <div className={bannerHomeStyles.videoWrapper}>
        <video
          ref={videoRef}
          className={bannerHomeStyles.video}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster="/fallback.jpg"
        >
          <source src={video} type="video/mp4" />
        </video>
      </div>

      {/* Content */}
      <div className={bannerHomeStyles.contentContainer}>
        <div className={bannerHomeStyles.h1Container}>
          <h1
            className={bannerHomeStyles.h1Text}
            style={{
              fontFamily: "'Playfair Display', serif",
              fontWeight: 600,
              letterSpacing: "0.03em",
            }}
          >
            <span className={bannerHomeStyles.h1SpanGray}>
              Designed for time
            </span>{" "}
            <span
              className={bannerHomeStyles.h1SpanGray}
              style={{ fontWeight: 700 }}
            >
              that matters
            </span>
          </h1>
        </div>
      </div>

    </div>
  );
};

export default BannerHome;