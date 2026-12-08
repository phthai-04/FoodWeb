import { useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import './index.css';

export default function ImageUploader({ image, file, onChange, disabled }) {
    const [preview, setPreview] = useState(null);
    const [error, setError] = useState('');
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        accept: { 'image/jpeg': ['.jpg', '.jpeg'], 'image/png': ['.png'], 'image/webp': ['.webp'], 'image/gif': ['.gif'] },
        disabled,
        maxSize: 5 * 1024 * 1024,
        multiple: false,
        onDropAccepted: ([file]) => { onChange(file); setError(''); },
        onDropRejected: () => setError('Chọn một ảnh JPG, PNG, WebP hoặc GIF tối đa 5 MB.'),
    });

    useEffect(() => {
        if (!file) {
            setPreview(null);
            setError('');
            return;
        }
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    return (
        <div className="image-uploader-wrapper">
            <div {...getRootProps({ className: `drop-zone ${isDragActive ? 'active' : ''}` })}>
                <input {...getInputProps({ 'aria-label': 'Ảnh sản phẩm' })} />
                <p>{isDragActive ? 'Thả ảnh vào đây…' : 'Kéo ảnh vào hoặc nhấn để chọn ảnh sản phẩm'}</p>
            </div>
            {error && <p role="alert">{error}</p>}
            {(preview || image) && <img src={preview || image} alt="Ảnh sản phẩm xem trước" className="preview-image" />}
            {file && <button type="button" onClick={() => onChange(null)} disabled={disabled}>Bỏ ảnh vừa chọn</button>}
        </div>
    );
}
