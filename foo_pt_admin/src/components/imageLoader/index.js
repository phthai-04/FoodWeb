import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import './index.css'; 

function ImageUploader({setImageFile, previewUrl, setPreviewUrl,foodUpdateImgUrl,setFoodUpdateImgUrl}) {
  

  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    setImageFile(file);
    setFoodUpdateImgUrl(null); 
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(file);
  }, [setImageFile,setPreviewUrl,setFoodUpdateImgUrl]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'image/*': [] },
    multiple: false,
  });

  return (
    <div className="image-uploader-wrapper">
      <div
        {...getRootProps()}
        className={`drop-zone ${isDragActive ? 'active' : ''}`}
      >
        <input {...getInputProps()} />
        <div className="icon">&#8682;</div>
        <p>{isDragActive ? 'Thả ảnh vào đây...' : 'Kéo ảnh vào hoặc nhấn để chọn ảnh'}</p>
      </div>

      {previewUrl && !foodUpdateImgUrl && (
        <div className="preview-section">
          <img src={previewUrl} alt="Preview" className="preview-image" />
        </div>
      )}
      {foodUpdateImgUrl && (
        <div className="preview-section">
          <img src={`http://localhost:5001/uploads/${foodUpdateImgUrl}`} alt="Preview" className="preview-image" />
        </div>
      )}

    </div>
  );
}

export default ImageUploader;
