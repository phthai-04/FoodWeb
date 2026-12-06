import { useState } from 'react';
import './index.css'
import { IoIosArrowDown } from "react-icons/io";

const Select=({data,selected,setSelected})=>{

    const [showOption,setShowOption]=useState(false);
    function liOnclick(item){
        setSelected(item);
    }

    return(
        
        <div className="select_box" onClick={()=>setShowOption(!showOption)}> 
            <span className="text"><span>{selected.name.length>20?selected.name.substring(0,11)+'...':selected.name}</span><IoIosArrowDown/></span>
            <ul className={`list_option ${showOption?'list_option_show':''}`}>
                {
                    data.map((item,index)=>(
                        <li key={index} className={`${item.id===selected.id ? 'li_selected':''}`} 
                        onClick={()=>liOnclick(item)}>{item.name}</li>
                    ))
                }
            </ul>
        </div>
    );
}

export default Select;