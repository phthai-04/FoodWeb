import "./product_detail.css";
import { RiShoppingCartLine } from "react-icons/ri";
import { FaUser } from "react-icons/fa";
import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { getCommentsApi, getProductByIdApi, postCommentsApi } from "../../../axios/user_api";
import { formatCurrency, priceCaculator } from "../../../func/func";
import { useDispatch } from "react-redux";
import { addToCart } from "../../../redux/slice/cartSlice";
const ProductDetailPage = () => {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [commentInputValue, setCommentInputValue] = useState("");
  const [comments, setComments] = useState([]);
  const dispatch = useDispatch();

  useEffect(() => {
    getProduct(id);
  }, [id]);

  const getProduct = async (id) => {
    let res = await getProductByIdApi(id);
    if (res && res.data) {
      setProduct(res.data);
      getComments(res.data.id);
    }
  };
  const getComments = async (product_id) => {
    let res = await getCommentsApi(product_id);
    if (res && res.data) {
      setComments(res.data);
    }
  };
  const handleAddToCart = (product_id, quantity = 1) => {
    dispatch(addToCart({ product_id: product_id, quantity: quantity }));
  };
  const handleBtnCommentInputChange = async (product_id, content) => {
    if(content && content.trim()){
        await postCommentsApi(product_id,content);
        getComments(product.id);
        setComments('');
    }
  };
  return (
    <div className="product_detail_section">
      <div className="product_detail">
        {product && (
          <div className="pd_top">
            <div className="p_image">
              <img
                src={process.env.REACT_APP_API_URL + product.image}
                alt="product_image"
              />
            </div>
            <div className="product_text">
              <p className="p_name">{product.name}</p>
              <p className="p_descripton">{product.description}</p>
              <p className="p_category">
                Loại: <span>{product.category.name}</span>
              </p>
              <p className="p_price">
                Giá niêm yết: <span>{formatCurrency(product.price)} VNĐ</span>
              </p>
              <p className="p_disount_percent">
                Ưu đãi: <span>{product.discount_percent}%</span>
              </p>
              <p className="p_true_price">
                Giá hiện tại:{" "}
                <span>
                  {formatCurrency(
                    priceCaculator(product.price, product.discount_percent)
                  )}
                </span>{" "}
                VNĐ
              </p>
              <div className="btn_box">
                <span
                  className="span_addToCart"
                  onClick={() => handleAddToCart(product.id, 1)}
                >
                  Thêm vào <RiShoppingCartLine />
                </span>
              </div>
            </div>
          </div>
        )}
        <div className="pd_bottom">
          <h4>Nhận xét của khách hàng</h4>
          <div className="list_comment">
            {comments &&
              comments.map((comment, index) => {
                return (
                  <div key={"comment" + index} className="comment">
                    <div className="line"></div>
                    <div className="beside_line">
                      <div className="user">
                        <span className="user_icon">
                          <FaUser />
                        </span>
                        <span className="user_name">{comment.user.name}</span>
                      </div>
                      <div className="content">
                        <span>{comment.content}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
          <div className="input_comment_box">
            <input
              className="input_comment"
              type="text"
              onChange={(event)=>setCommentInputValue(event.target.value)}
              value={commentInputValue}
              placeholder="Cảm nhận của bạn về món ăn này..."
            />
            <span className="btn_post_comment" onClick={()=>handleBtnCommentInputChange(product.id,commentInputValue)}>Đăng</span>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProductDetailPage;
