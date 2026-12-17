import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Upload, Trash2, Maximize, ArrowLeftRight, Clock, Image as ImageIcon, ArrowLeft } from 'lucide-react';
import axios from 'axios';
import Layout from '../../../common/components/Layout';
import { AuthImage, openAuthImage } from '../../../common/utils/authImage';

export default function WoundImageManagement() {
  const role = (localStorage.getItem('role') || 'doctor').toLowerCase();
  // Wound-care workflow: only the nurse performing the dressing uploads or
  // deletes photos — the doctor only reviews them (the backend enforces
  // this too, via @PreAuthorize hasRole('NURSE') on the write endpoints).
  const isNurse = role === 'nurse';
  const { caseId } = useParams();
  const navigate = useNavigate();

  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState(caseId || '');
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Upload States
  const [file, setFile] = useState(null);
  const [description, setDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // Compare States
  const [compareMode, setCompareMode] = useState(false);
  const [image1, setImage1] = useState(null);
  const [image2, setImage2] = useState(null);

  const token = localStorage.getItem('token');

  useEffect(() => {
    // Load cases for dropdown
    const fetchCases = async () => {
      try {
        const res = await axios.get('http://localhost:8080/api/wound-cases', { headers: { Authorization: `Bearer ${token}` } });
        setCases(res.data);
        if (!selectedCaseId && res.data.length > 0) {
          setSelectedCaseId(res.data[0].id.toString());
        }
      } catch (err) {
        console.error('Failed to load cases:', err);
      }
    };
    fetchCases();
  }, []);

  useEffect(() => {
    if (selectedCaseId) {
      fetchImages();
      // Reset compare when changing cases
      setCompareMode(false);
      setImage1(null);
      setImage2(null);
    }
  }, [selectedCaseId]);

  const fetchImages = async () => {
    if (!selectedCaseId) return;
    setRefreshing(true);
    try {
      const res = await axios.get(`http://localhost:8080/api/wound-images/wound/${selectedCaseId}`, { headers: { Authorization: `Bearer ${token}` } });
      // Sort newest first
      const sorted = res.data.sort((a, b) => new Date(b.uploadDate) - new Date(a.uploadDate));
      setImages(sorted);
    } catch (err) {
      console.error('Failed to load images:', err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleFileUpload = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      alert("Please select or capture a file first.");
      return;
    }
    if (!selectedCaseId) {
      alert("Please select a wound case.");
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append('woundCaseId', selectedCaseId);
    formData.append('description', description);
    formData.append('uploadedBy', localStorage.getItem('username') || 'Staff');
    formData.append('file', file);

    try {
      // Deliberately NOT setting Content-Type here. Setting it to a bare
      // 'multipart/form-data' string (no boundary) stops the browser from
      // attaching its own auto-generated boundary parameter, so Spring
      // can't parse the multipart body at all and the upload fails with a
      // 500 every time, regardless of the file. Leaving Content-Type unset
      // lets the browser set the full header itself, boundary included.
      await axios.post('http://localhost:8080/api/wound-images', formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Reset
      setFile(null);
      setDescription('');
      fetchImages(); // refresh
    } catch (err) {
      console.error('Upload failed', err);
      alert('Failed to upload image.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this image?")) {
      try {
        await axios.delete(`http://localhost:8080/api/wound-images/${id}`, { headers: { Authorization: `Bearer ${token}` } });
        fetchImages();
      } catch (err) {
        console.error('Failed to delete', err);
        alert('Failed to delete image.');
      }
    }
  };

  const toggleCompare = (img) => {
    if (!compareMode) {
      setCompareMode(true);
      setImage1(img);
    } else {
      if (!image1) {
        setImage1(img);
      } else if (!image2 && image1.id !== img.id) {
        setImage2(img);
      } else if (image1.id === img.id) {
        setImage1(null);
      } else if (image2 && image2.id === img.id) {
        setImage2(null);
      } else {
        // if both are selected and we click a 3rd, replace the second one
        setImage2(img);
      }
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Unknown';
    return new Date(dateStr).toLocaleString();
  };

  return (
      <Layout pageTitle="Wound Image Management" role={role}>
        <div>
          <button
              onClick={() => navigate(-1)}
              className="btn btn-secondary"
              style={{ marginBottom: '1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <ArrowLeft size={16} /> Back to Case
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <div>
              <h1 style={{ margin: 0 }}>Wound Image Management</h1>
              <p style={{ color: 'var(--color-text-secondary)', marginTop: '0.25rem' }}>Capture, view, and compare clinical wound images over time</p>
            </div>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <select
                  className="form-input"
                  style={{ width: '300px', fontWeight: 600 }}
                  value={selectedCaseId}
                  onChange={(e) => setSelectedCaseId(e.target.value)}
              >
                <option value="" disabled>Select Target Wound Case</option>
                {cases.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.woundId || `W-${c.id}`} - {c.woundLocation}
                    </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>

            {/* Left Side: Upload / Capture — nurse only */}
            <div style={{ flex: '1 1 350px', minWidth: '350px' }}>
              <div className="card" style={{ position: 'sticky', top: '10px' }}>
                <h2 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Add New Image</h2>

                {isNurse ? (
                    <form onSubmit={handleUploadSubmit}>
                      <div className="form-group" style={{ marginBottom: '1rem' }}>
                        <label className="form-label">Select Image File</label>
                        <input type="file" accept="image/*" onChange={handleFileUpload} className="form-input" />
                        {file && (
                            <div style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: '#10b981' }}>Selected: {file.name}</div>
                        )}
                      </div>

                      <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                        <label className="form-label">Notes / Description (Optional)</label>
                        <textarea
                            className="form-input"
                            rows="3"
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            placeholder="e.g., Slough increased, margins healthy"
                        />
                      </div>

                      <button
                          type="submit"
                          className="btn btn-primary"
                          style={{ width: '100%', padding: '0.875rem' }}
                          disabled={!file || isUploading}
                      >
                        {isUploading ? 'Uploading...' : 'Upload Image'}
                      </button>
                    </form>
                ) : (
                    <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
                      Wound photos are uploaded by the nurse performing the dressing. As {role === 'doctor' ? 'the doctor' : 'staff'}, you can view and compare images here.
                    </p>
                )}
              </div>
            </div>

            {/* Right Side: Gallery & Compare */}
            <div style={{ flex: '2 1 500px' }}>

              {compareMode && (
                  <div className="card" style={{ marginBottom: '1.5rem', background: '#f8fafc', border: '1px solid #cbd5e1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                      <h2 style={{ fontSize: '1.1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <ArrowLeftRight size={18} color="var(--color-primary)" /> Compare Mode
                      </h2>
                      <button onClick={() => { setCompareMode(false); setImage1(null); setImage2(null); }} className="btn btn-secondary" style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}>
                        Close Compare
                      </button>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem' }}>
                      <div style={{ flex: 1, background: '#fff', padding: '1rem', borderRadius: '8px', border: '1px dashed #cbd5e1', textAlign: 'center' }}>
                        <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--color-text-secondary)' }}>Image 1 (Baseline)</h4>
                        {image1 ? (
                            <div>
                              <AuthImage src={image1.imageUrl} alt="Img 1" style={{ width: '100%', maxHeight: '250px', objectFit: 'contain', borderRadius: '4px' }} />
                              <div style={{ fontSize: '0.8rem', marginTop: '0.5rem' }}>{formatDate(image1.uploadDate)}</div>
                            </div>
                        ) : (
                            <div style={{ color: '#94a3b8', padding: '2rem 0' }}>Select an image from below</div>
                        )}
                      </div>

                      <div style={{ flex: 1, background: '#fff', padding: '1rem', borderRadius: '8px', border: '1px dashed #cbd5e1', textAlign: 'center' }}>
                        <h4 style={{ margin: '0 0 0.5rem 0', color: 'var(--color-text-secondary)' }}>Image 2 (Current)</h4>
                        {image2 ? (
                            <div>
                              <AuthImage src={image2.imageUrl} alt="Img 2" style={{ width: '100%', maxHeight: '250px', objectFit: 'contain', borderRadius: '4px' }} />
                              <div style={{ fontSize: '0.8rem', marginTop: '0.5rem' }}>{formatDate(image2.uploadDate)}</div>
                            </div>
                        ) : (
                            <div style={{ color: '#94a3b8', padding: '2rem 0' }}>Select a second image</div>
                        )}
                      </div>
                    </div>
                  </div>
              )}

              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h2 style={{ fontSize: '1.1rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ImageIcon size={18} /> Image Gallery ({images.length})
                  </h2>
                  <button
                      onClick={() => setCompareMode(!compareMode)}
                      className={`btn ${compareMode ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ padding: '0.4rem 0.75rem', fontSize: '0.875rem' }}
                  >
                    <ArrowLeftRight size={14} /> {compareMode ? 'Comparing...' : 'Compare Mode'}
                  </button>
                </div>

                {refreshing && <div style={{ color: 'var(--color-text-secondary)', marginBottom: '1rem' }}>Loading images...</div>}

                {!refreshing && images.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-secondary)', background: '#f8fafc', borderRadius: '8px' }}>
                      <ImageIcon size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
                      <p>No images found for this case.</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
                      {images.map(img => {
                        const isSelected = (image1?.id === img.id || image2?.id === img.id);
                        return (
                            <div
                                key={img.id}
                                style={{
                                  border: isSelected ? '2px solid var(--color-primary)' : '1px solid #e2e8f0',
                                  borderRadius: '8px', overflow: 'hidden',
                                  cursor: compareMode ? 'pointer' : 'default',
                                  transition: 'all 0.2s ease',
                                  boxShadow: isSelected ? '0 0 0 3px rgba(56, 189, 248, 0.2)' : 'none'
                                }}
                                onClick={() => compareMode && toggleCompare(img)}
                            >
                              <div style={{ width: '100%', height: '150px', background: '#f1f5f9', position: 'relative' }}>
                                <AuthImage
                                    src={img.imageUrl}
                                    alt="Wound"
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                                {isSelected && (
                                    <div style={{ position: 'absolute', top: 5, right: 5, background: 'var(--color-primary)', color: '#fff', borderRadius: '50%', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 'bold' }}>
                                      ✓
                                    </div>
                                )}
                              </div>
                              <div style={{ padding: '0.75rem' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', display: 'flex', alignItems: 'center', gap: '0.25rem', marginBottom: '0.25rem' }}>
                                  <Clock size={12} /> {formatDate(img.uploadDate)}
                                </div>
                                <div style={{ fontSize: '0.8125rem', marginBottom: '0.5rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {img.description || 'No description'}
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                                  <button
                                      className="btn btn-secondary"
                                      style={{ flex: 1, padding: '0.25rem', fontSize: '0.75rem' }}
                                      onClick={(e) => { e.stopPropagation(); openAuthImage(img.imageUrl); }}
                                  >
                                    <Maximize size={12} /> View
                                  </button>
                                  {isNurse && (
                                      <button
                                          className="btn btn-secondary"
                                          style={{ flex: 1, padding: '0.25rem', fontSize: '0.75rem', color: '#ef4444' }}
                                          onClick={(e) => { e.stopPropagation(); handleDelete(img.id); }}
                                      >
                                        <Trash2 size={12} /> Delete
                                      </button>
                                  )}
                                </div>
                              </div>
                            </div>
                        );
                      })}
                    </div>
                )}
              </div>

            </div>
          </div>
        </div>
      </Layout>
  );
}