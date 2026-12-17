import { useState, useEffect } from 'react';
import axios from 'axios';
import { Trash2, Upload, Image as ImageIcon } from 'lucide-react';
import { AuthImage, openAuthImage } from '../../../common/utils/authImage';

export default function ImageGallery({ woundCaseId }) {
  const [images, setImages] = useState([]);
  const [file, setFile] = useState(null);
  const [description, setDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Wound-care workflow: only the nurse performing the dressing uploads or
  // deletes photos here — the doctor only reviews them at validation time.
  // The backend enforces this too (WoundImageController is @PreAuthorize
  // hasRole('NURSE') on upload/replace/delete); this just hides the
  // controls a doctor couldn't use anyway.
  const role = (localStorage.getItem('role') || '').toUpperCase();
  const isNurse = role === 'NURSE';
  const currentUser = localStorage.getItem('username') || 'Staff';

  useEffect(() => {
    fetchImages();
  }, [woundCaseId]);

  const fetchImages = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`http://localhost:8080/api/wound-images/wound/${woundCaseId}`, { headers: { Authorization: `Bearer ${token}` } });
      setImages(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      alert('Please select an image file to upload.');
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append('woundCaseId', woundCaseId);
    formData.append('description', description);
    formData.append('uploadedBy', currentUser);
    formData.append('file', file);

    try {
      const token = localStorage.getItem('token');
      await axios.post('http://localhost:8080/api/wound-images', formData, {
        headers: { 'Content-Type': 'multipart/form-data', Authorization: `Bearer ${token}` }
      });
      setFile(null);
      setDescription('');

      // Reset the file input element visually
      const fileInput = document.getElementById(`file-upload-${woundCaseId}`);
      if (fileInput) fileInput.value = '';

      fetchImages();
    } catch (err) {
      alert(err.response?.data?.message || err.response?.data || 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this image?')) return;
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`http://localhost:8080/api/wound-images/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      fetchImages();
    } catch (err) {
      alert('Delete failed');
    }
  };

  return (
      <div className="card">
        <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <ImageIcon size={18} color="var(--color-primary)" /> Wound Images ({images.length})
        </h2>

        {isNurse ? (
            <form
                onSubmit={handleUpload}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 1.5fr auto',
                  gap: '1rem',
                  alignItems: 'end',
                  marginBottom: '1.5rem',
                  padding: '1rem',
                  background: 'var(--color-bg)',
                  borderRadius: '8px',
                  border: '1px solid var(--color-border)'
                }}
            >
              <div className="form-group">
                <label className="form-label">Image File</label>
                <input
                    id={`file-upload-${woundCaseId}`}
                    type="file"
                    onChange={(e) => setFile(e.target.files[0])}
                    className="form-input"
                    accept="image/*"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <input
                    type="text"
                    placeholder="e.g. Slough increased, margins healthy"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="form-input"
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={isUploading} style={{ height: '38px' }}>
                <Upload size={16} /> {isUploading ? 'Uploading...' : 'Upload'}
              </button>
            </form>
        ) : (
            <div style={{ padding: '0.75rem 1rem', marginBottom: '1.5rem', background: 'var(--color-bg)', borderRadius: '8px', border: '1px solid var(--color-border)', fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
              Wound photos are uploaded by the nurse performing the dressing.
            </div>
        )}

        {images.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--color-text-secondary)', background: 'var(--color-bg)', borderRadius: '8px' }}>
              <ImageIcon size={40} style={{ opacity: 0.3, marginBottom: '0.75rem' }} />
              <p style={{ margin: 0 }}>No images found for this case.</p>
            </div>
        ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '1rem' }}>
              {images.map(img => (
                  <div key={img.id} style={{ border: '1px solid var(--color-border)', borderRadius: '8px', overflow: 'hidden' }}>
                    <AuthImage
                        src={img.imageUrl}
                        alt={img.description}
                        style={{ width: '100%', height: '150px', objectFit: 'cover', cursor: 'pointer' }}
                        onClick={() => openAuthImage(img.imageUrl)}
                    />
                    <div style={{ padding: '0.6rem 0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ margin: 0, fontSize: '0.8125rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{img.description || 'No description'}</p>
                        <small style={{ color: 'var(--color-text-secondary)' }}>By: {img.uploadedBy}</small>
                      </div>
                      {isNurse && (
                          <button onClick={() => handleDelete(img.id)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', flexShrink: 0 }}>
                            <Trash2 size={16} />
                          </button>
                      )}
                    </div>
                  </div>
              ))}
            </div>
        )}
      </div>
  );
}