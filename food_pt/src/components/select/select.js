import { useState,useEffect } from 'react';
import './select.css'
import { IoIosArrowDown } from "react-icons/io";

const Select=({data})=>{

    const [itemSelected, setItemSelected]=useState(data[0]);

    useEffect(() => {
        if (data && data.length > 0) {
            setItemSelected(data[0]);
        }
    }, [data]);

    function liOnclick(item){
        setItemSelected(item);
    }

    return(
        
        <div className="select_box"> 
            <span className="text"><span>{itemSelected.name.length>20?itemSelected.name.substring(0,11)+'...':itemSelected.name}</span><IoIosArrowDown/></span>
            <ul className="list_option">
                {
                    data.map((item,index)=>(
                        <li key={index} className={`${item.id===itemSelected.id ? 'li_selected':''}`} 
                        onClick={()=>liOnclick(item)}>{item.name}</li>
                    ))
                }
            </ul>
        </div>
    );
}

export default Select;