import ImageUploader from '../../components/imageLoader';
import Select from '../../components/select';
import './index.css';
import { GrFormNext } from "react-icons/gr";
import { GrFormPrevious } from "react-icons/gr";
import { MdDelete } from "react-icons/md";
import { FaPencilAlt } from "react-icons/fa";
import { deleteFoodApi, getFoodApi, postFoodApi, putFoodApi } from '../../axios/admin_api';
import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';
import { FormatMoney } from '../../func';
const ProductPage=()=>{

    const [foods,setFoods]=useState([]);
    const categories=useSelector((state)=>state.category.items);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [imageFile, setImageFile] = useState(null);
    const [foodUpdateImgUrl,setFoodUpdateImgUrl]=useState(null);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(null);
    const [showCreate,setShowCreate]=useState(true);
    const pageSize = 10;

    const [messErr,setMessErr]=useState('');

    const [foodInput,setFoodInput]=useState({
        foodItemId:null,
        name:'',
        price:'',
        imageUrl:'',
        description:'',
        isAvailable:true,
        category:{
            id:'',
            name:''
        }
    });
    const [categorySelected,setCategorySelected]=useState({id:null,name:'Danh mục'});
    
    useEffect(()=>{
        setFoodInput(prev=>({...prev,category:categorySelected}));
    },[categorySelected])
    useEffect(()=>{
        loadProducts(page);
    },[page])

    const loadProducts=async(pageNumber)=>{
        try{
            let res=await getFoodApi(pageNumber,pageSize);
            if(res && res.data){
                setFoods(res.data.items);
                setTotalPages(res.data.totalPages);
            }

        }catch(error){
            if (error.response) {
                setMessErr(error.response.data);
            } else if (error.request) {
                setMessErr("Không nhận được phản hồi từ server:");
            } else {
                setMessErr("Lỗi không xác định:");
            }
        }
        
    }
    const handleCreate= async()=>{
        if(!showCreate){
            return;
        }
        if(!foodInput.name.trim()){
            setMessErr('Bạn chưa nhập tên cho sản phẩm!');
            return;
        }
        if(foodInput.category.id===null){
            setMessErr('Bạn chưa chọn danh mục cho sản phẩm!');
            return;
        }
        if(!foodInput.price.trim()){
            setMessErr('Bạn chưa nhập giá của sản phẩm!');
            return;
        }
        if(!isValidPrice(foodInput.price)){
            setMessErr('Giá của sản phẩm phải là số!');
            return;
        }
        if(!foodInput.description.trim()){
            setMessErr('Bạn chưa nhập mô tả cho sản phẩm!');
            return;
        }
        if(!imageFile){
            setMessErr('Bạn chưa chọn ảnh cho sản phẩm!');
            return;
        }
        try{
            let res = await postFoodApi(foodInput,imageFile);
            if(res && res.data){
                handleClear();
                return;
            }
        }catch(error){
            if(error.response){
                setMessErr(error.response.data.message);
            } else {
                setMessErr("Lỗi không xác định:");

            }
        }
    }
    function isValidPrice(value) {
        return !isNaN(value) && isFinite(value) && Number(value) >= 0;
    }
    const updateIconOnClick=(foodUpdate)=>{
        setFoodInput({...foodUpdate});
        setFoodUpdateImgUrl(foodUpdate.imageUrl);
        setImageFile(null);
        setPreviewUrl(null);
        setShowCreate(false);
    }
    const handleUpdate=async()=>{
        if(showCreate){
            return;
        }
        if(!foodInput.foodItemId){
            setMessErr('Chưa chọn sản phẩm cần cập nhật!');
            return;
        }
        if(!foodInput.name.trim()){
            setMessErr('Bạn chưa nhập tên cho sản phẩm!');
            return;
        }
        if(foodInput.category.id===null){
            setMessErr('Bạn chưa chọn danh mục cho sản phẩm!');
            return;
        }
        if(!(foodInput.price+'').trim()){
            setMessErr('Bạn chưa nhập giá của sản phẩm!');
            return;
        }
        if(!isValidPrice(foodInput.price)){
            setMessErr('Giá của sản phẩm phải là số!');
            return;
        }
        if(!foodInput.description.trim()){
            setMessErr('Bạn chưa nhập mô tả cho sản phẩm!');
            return;
        }

        try{
            let res =await putFoodApi(foodInput,imageFile);
            if(res && res.data){
                handleClear();
                loadProducts(page);
                return;
            }
        }catch(error){
            if(error.response){
                setMessErr(error.response.data.message);
                return;
            }
            else{
                setMessErr("Lỗi không xác định:");
            }
        }
        
    }
    const handleDelete= async(food_id)=>{
        const isConformed=window.confirm('Bạn có chắc chắn muỗn xóa không?');
        if(isConformed){
            try{
                let res =await deleteFoodApi(food_id);
                if(res){
                    if(foods.length===1 && page>1){
                        handleClear();
                        setPage(page-1);
                        return;
                    }
                    handleClear();
                    loadProducts(page);
                }
            }catch(error){
                setMessErr(error.message);
                return;
            }
        }
    }
    const handleClear=()=>{
        setFoodInput({
            foodItemId:'',
            name:'',
            price:'',
            description:'',
            isAvailable:true,
            category:{
                id:'',
                name:''
            }
        });
        setCategorySelected({id:null,name:'Danh mục'});
        setPreviewUrl(null);
        setImageFile(null);
        setFoodUpdateImgUrl(null);
        setShowCreate(true);
        loadProducts(page);
    }
    // ======================================================================
    return(
        <div className='product_page'>
            <h3>Sản phẩm</h3>
            <div className='pp_top'>
                <div className='cp_inputs'>
                    <div className='input_item'>
                        <input 
                            type='text' 
                            className='input' 
                            placeholder='Tên sản phẩm...'
                            value={foodInput.name}
                            onChange={(event)=>setFoodInput({...foodInput,name:event.target.value})}
                        />
                        <Select data={categories} selected={categorySelected} setSelected={setCategorySelected}/>
                        <input 
                            type='text' 
                            className='input' 
                            placeholder='Giá...'
                            value={foodInput.price}
                            onChange={(event)=>setFoodInput({...foodInput,price:event.target.value})}
                        />

                        <label className='input'>
                            <input 
                                className='ip_checkbox' 
                                type='checkbox' 
                                checked={!foodInput.isAvailable} 
                                onChange={(event)=>setFoodInput({...foodInput,isAvailable:!event.target.checked})}
                            />
                            Hết hàng
                        </label>
                    </div>
                    <div className='input_item'>
                        <textarea 
                            className='input' 
                            type='text' 
                            placeholder='Description...'
                            value={foodInput.description}
                            onChange={(event)=>setFoodInput({...foodInput,description:event.target.value})}
                        />
                    </div>
                </div>
                <ImageUploader 
                    setImageFile={setImageFile} 
                    previewUrl={previewUrl} 
                    setPreviewUrl={setPreviewUrl}
                    foodUpdateImgUrl={foodUpdateImgUrl}
                    setFoodUpdateImgUrl={setFoodUpdateImgUrl}
                />
                <div className='button_list'>
                    <span className={`bl_create btn_span ${showCreate?'':'none'}`}  onClick={()=>handleCreate()}>Tạo</span>
                    <span className={`bl_update btn_span ${showCreate?'none':''}`} onClick={()=>handleUpdate()}>Cập nhật</span>
                    <span className={`bl_clear btn_span ${showCreate?'none':''}`} onClick={()=>handleClear()}>Hủy</span>
                </div>
                
            </div>
            {
                messErr && <p className='mess'>{messErr}</p>
            }
            <div className='pp_bottom'>
                <div className='product_list'>
                    <div className='p_item head'>
                        <div className='pl_stt w_5'>STT</div>
                        <div className='head_img'>Ảnh</div>
                        <div className='pl_name w_18'>Tên sản phẩm</div>
                        <div className='pl_price w_12'>Giá VNĐ</div>
                        <div className='pl_category w_15'>Danh mục</div>
                        <div className='pl_available w_8'>Trạng thái</div>
                        <div className='pl_description w_23'>Mô tả</div>
                        <div className='pl_action'>Thao tác</div>
                    </div>
                    {foods && foods.map((food,index)=>{
                        return <div key={'food'+index} className='p_item'>
                                    <div className='pl_stt w_5'>{index+1}</div>
                                    <img src={`http://localhost:5001/uploads/${food.imageUrl}`} alt='p_image'/>
                                    <div className='pl_name w_18'>{food.name}</div>
                                    <div className='pl_price w_12'>{FormatMoney(food.price)}</div>
                                    <div className='pl_category w_15'>{food.category.name}</div>
                                    <div className='pl_available w_8'>Đang bán</div>
                                    <div className='pl_description w_23'>Chiếc bánh mì giòn rụm, vàng ươm...
                                        <div className='hidden_description'>
                                            {food.description}
                                        </div>
                                    </div>
                                    <div className='pl_action'><span className='remove_icon' onClick={()=>handleDelete(food.foodItemId)}><MdDelete/></span><span className='update_icon' onClick={()=>updateIconOnClick(food)}><FaPencilAlt/></span></div>
                                </div>
                        })

                    }
                </div>
            </div>
            <div className='pageNavi_box'>
                <div className='pb'>
                    <span className='pb_btn' onClick={()=>{if(page > 1) setPage(page - 1);}}><GrFormPrevious/></span>
                    { totalPages && Array.from({ length: totalPages }, (_, index) => (
                        <span key={'span'+index} className={`pb_number ${page===index+1?'nav_active':''}`} onClick={()=>setPage(index+1)}>{index + 1}</span>
                    ))}
                    <span className='pb_btn'onClick={()=>{if(page<totalPages) setPage(page+1);}}><GrFormNext/></span>
                </div>
            </div>
        </div>
    );
}
export default ProductPage;