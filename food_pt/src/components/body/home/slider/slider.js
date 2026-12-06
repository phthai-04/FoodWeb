import React from "react";
import Slider from "react-slick";
import FoodMaterial from '../../../../assets/images/foodmaterial.png';
import Foods from '../../../../assets/images/foods.png';
import './slider.css';
const MainSlider = () => {
  const settings = {
    dots: true,
    infinite: true,
    speed: 700,
    slidesToShow: 1,
    slidesToScroll: 1,
    fade: true,
  };

  return (
    <div className="mainSlider container_fluid">
        <Slider {...settings}>
          <div className="slide">
            <img src={FoodMaterial} alt="slide"/>
          </div>
          <div className="slide">
            <img src={Foods} alt="slide"/>
          </div>
          <div className="slide">
            <img src={FoodMaterial} alt="slide"/>
          </div>
          
        </Slider>
    </div>
  );
};

export default MainSlider;
