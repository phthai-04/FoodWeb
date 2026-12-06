import './index.css';
import { MdDelete } from "react-icons/md";
import { FaPencilAlt } from "react-icons/fa";
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createNewCategory, deleteCategory, updateCategory } from '../../redux/categorySlice';
const CategoryPage=()=>{

    const categories=useSelector((state)=>state.category.items);
    const dispatch=useDispatch();

    const [inputCategory,setInputCategory]=useState({id: '',name: ''});
    const [showButtonCreate,setShowButtonCreate]=useState(true);
    const [messErr,setMessErr]=useState('');


    const handleCreate=()=>{
        if(inputCategory.name && inputCategory.name.trim()){
            let checkExist=categories.some((category)=>category.name.trim().toLowerCase()===inputCategory.name.trim().toLowerCase());
            if(checkExist){
                setMessErr('Danh mục đã tồn tại!');
                return;
            }
            dispatch(createNewCategory(inputCategory.name));
            setMessErr('');
            setInputCategory({id:'',name:''});
        }
    }

    const handleUpdate=()=>{
        if(inputCategory.name && inputCategory.name.trim() && inputCategory.id){

            const categoryUpdating=categories.find((category)=>category.id===inputCategory.id);
            if(categoryUpdating.name.trim().toLowerCase() === inputCategory.name.trim().toLowerCase()){
                setMessErr('');
                setInputCategory({id:'',name:''});
                return;
            }
            let checkExist=categories.some((category)=>category.name.trim().toLowerCase()===inputCategory.name.trim().toLowerCase() &&
                                            category.id!==inputCategory.id);
            if(checkExist){
                setMessErr('Danh mục đã tồn tại!');
                return;
            }
            dispatch(updateCategory(inputCategory));
            setMessErr('');
            setInputCategory({id:'',name:''});
        }
    }

    const handleDelete=(category_id)=>{
        const isConformed=window.confirm('Bạn có chắc chắn muỗn xóa không?');
        if(isConformed){
            dispatch(deleteCategory(category_id));
        }
    }
    const handleClear=()=>{
        setInputCategory({id:'',name:''});
        setShowButtonCreate(true);
        setMessErr('');
    }

    const handleUpateIcon=(category)=>{
        setInputCategory({id:category.id,name:category.name});
        setShowButtonCreate(false);
    }
    return(
        <div className='category_page'>
            <div className='cp_create'>
                <h3>Danh mục sản phẩm</h3>
                <div className='cp_input_box'>
                    <input type='text'placeholder='Tên danh mục...' value={inputCategory.name}
                     onChange={(event)=>setInputCategory({...inputCategory,name:event.target.value})} />
                    <span className={`cp_btn_create btn_span ${showButtonCreate?'':'none'}`} onClick={()=>handleCreate()}>Tạo</span>
                    <span className={`cp_btn_update btn_span ${showButtonCreate?'none':''}`} onClick={()=>handleUpdate()}>Cập nhật</span>
                    <span className={`cp_btn_clear btn_span ${showButtonCreate?'none':''}`} onClick={()=>handleClear()}>Hủy</span>
                </div>
                {
                    messErr && <p className='mess'>{messErr}</p>
                }
            </div>
            <div className='cp_list'>
                <div className='head_list item'>
                    <span className='hl_number'>STT</span>
                    <span className='hl_category_name'>Tên danh mục</span>
                    <span className='hl_button'>Sửa Xóa</span>
                </div>
            </div>
            <div className='cp_list'>
                {
                    categories && categories.map((category,index)=>{
                        return <div key={'cate'+index} className='item'>
                                    <span className='hl_number'>{index+1}</span>
                                    <span className='hl_category_name'>{category.name}</span>
                                    <span className='hl_button'><span className='remove_icon' onClick={()=>handleDelete(category.id)}><MdDelete/></span>
                                    <span className='update_icon' onClick={()=>handleUpateIcon(category)}><FaPencilAlt/></span></span>
                                </div>
                    })
                }
                
            </div>
        </div>
    );
}
export default CategoryPage;