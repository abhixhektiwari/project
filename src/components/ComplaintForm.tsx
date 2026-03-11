import React, { useState } from 'react';
import { Send, Upload, Train, User, Phone, Mail } from 'lucide-react';
import { analyzeComplaintWithAI, analyzeMediaWithAI } from '../utils/aiService';
import { useNotification } from '../context/NotificationContext';
import StationSearch from './StationSearch';
import TrainSearch from './TrainSearch';

interface Complaint {
  id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  submittedBy: string;
  trainNumber: string;
  date: string;
  description: string;
  assignedTo: string;
  location: string;
  aiAnalysis?: string;
}

interface ComplaintFormProps {
  setComplaints: React.Dispatch<React.SetStateAction<Complaint[]>>;
}

const ComplaintForm: React.FC<ComplaintFormProps> = ({ setComplaints }) => {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    title: '',
    category: '',
    subcategory: '',
    trainNumber: '',
    trainName: '',
    coachNumber: '',
    seatNumber: '',
    journeyDate: '',
    fromStation: '',
    toStation: '',
    description: '',
    urgency: 'Medium'
  });

  const { addNotification } = useNotification();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [aiClassification, setAiClassification] = useState('');

  // Multimodal State
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const categories = {
    'Safety': ['Platform Safety', 'Coach Safety', 'Signal Issues', 'Track Problems', 'Security Concerns'],
    'Cleanliness': ['Toilet Cleanliness', 'Coach Cleanliness', 'Platform Cleanliness', 'Water Quality', 'Waste Management'],
    'Punctuality': ['Train Delay', 'Early Departure', 'Schedule Changes', 'Cancellation Issues'],
    'Facilities': ['AC/Heating Issues', 'Lighting Problems', 'Water Supply', 'Electrical Issues', 'Seating Problems'],
    'Ticketing': ['Booking Issues', 'Refund Problems', 'Waitlist Issues', 'Fare Discrepancies', 'E-ticket Problems'],
    'Catering': ['Food Quality', 'Overcharging', 'Poor Service', 'Food Safety', 'Availability Issues'],
    'Staff Behavior': ['Rude Behavior', 'Corruption', 'Poor Service', 'Discrimination', 'Unprofessional Conduct']
  };

  // We will now use real AI on submit, so we can remove the simulated classifyComplaint function.

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === 'phone') {
      const regex = /^[0-9+\-\s()]*$/;
      if (!regex.test(value)) return;
    }

    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Drag and Drop Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileSelect(e.target.files[0]);
    }
  };

  const handleFileSelect = (file: File) => {
    if (file.size > 50 * 1024 * 1024) { // 50MB limit
      alert("File size exceeds 50MB limit");
      return;
    }

    setUploadedFile(file);

    // Create preview for images
    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    } else {
      setPreviewUrl(null);
    }
  };

  const removeFile = () => {
    setUploadedFile(null);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }
  };

  const generateComplaintId = () => {
    const prefix = 'RLY';
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    return `${prefix}${year}${random}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setAiClassification('Analyzing your complaint with AI...');

    // Call the real Gemini AI (Simulated Mock if network fails)
    let analysis;
    try {
      analysis = await analyzeComplaintWithAI(formData.title, formData.description, formData.category);
    } catch {
      analysis = { priority: 'High', department: 'General Support', classification: 'General Issue' };
    }

    // Real Multimodal AI Extension
    let multimodalClassificationMessage = analysis.classification;
    if (uploadedFile) {
      setAiClassification('Analyzing your Media File (Image/Video/Audio) using Gemini...');

      try {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(uploadedFile);
          reader.onload = () => {
            if (typeof reader.result === 'string') {
              // We only need the base64 part, not the data:image/png;base64, prefix
              const base64 = reader.result.split(',')[1];
              resolve(base64);
            } else {
              reject('Failed to read file as base64 string');
            }
          };
          reader.onerror = error => reject(error);
        });

        const mediaAnalysis = await analyzeMediaWithAI(
          base64Data,
          uploadedFile.type,
          formData.title,
          formData.category
        );

        multimodalClassificationMessage += ` | [AI MEDIA ANALYSIS]: ${mediaAnalysis.analysis}`;

        if (mediaAnalysis.priorityAdjustment && mediaAnalysis.priorityAdjustment !== analysis.priority) {
          multimodalClassificationMessage += ` | [PRIORITY ESCALATED]: Adjusted to ${mediaAnalysis.priorityAdjustment} based on visual evidence. (Confidence: ${mediaAnalysis.confidence}%)`;
          analysis.priority = mediaAnalysis.priorityAdjustment;
        } else {
          multimodalClassificationMessage += ` | (Confidence: ${mediaAnalysis.confidence}%)`;
        }
      } catch (err) {
        console.error("Failed to analyze media:", err);
        multimodalClassificationMessage += ` | [AI MEDIA ANALYSIS FAILED]`;
      }
    }

    setAiClassification(multimodalClassificationMessage);

    const newComplaint: Complaint = {
      id: generateComplaintId(),
      title: formData.title,
      category: formData.category,
      priority: analysis.priority,
      status: 'Submitted',
      submittedBy: formData.name,
      trainNumber: formData.trainName ? `${formData.trainNumber} - ${formData.trainName}` : formData.trainNumber,
      date: new Date().toISOString().split('T')[0],
      description: formData.description,
      assignedTo: analysis.department,
      location: `${formData.fromStation} - ${formData.toStation}`,
      aiAnalysis: multimodalClassificationMessage
    };

    try {
      const response = await fetch('/api/complaints', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newComplaint),
      });

      if (!response.ok) {
        throw new Error('Failed to submit complaint to server');
      }

      setComplaints(prev => [newComplaint, ...prev]);

      // Reset form
      setFormData({
        name: '', phone: '', email: '', title: '', category: '', subcategory: '', trainNumber: '',
        trainName: '', coachNumber: '', seatNumber: '', journeyDate: '', fromStation: '', toStation: '',
        description: '', urgency: 'Medium'
      });
      removeFile();
    } catch (error) {
      console.error(error);
      setAiClassification('Failed to submit complaint to the server.');
      setIsSubmitting(false);
      return;
    }

    // Short delay so user can read the AI classification result before alert
    setTimeout(() => {
      setAiClassification('');
      setIsSubmitting(false);
      addNotification(
        analysis.priority === 'Emergency' ? 'error' : 'success',
        'Complaint Registered',
        `ID: ${newComplaint.id} | Priority: ${analysis.priority} | Department: ${analysis.department}`
      );
    }, 2500);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="border-b border-gray-200 pb-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Submit Railway Complaint</h2>
          <p className="text-gray-600 mt-2">
            Our AI-powered system will automatically classify and prioritize your complaint for faster resolution.
          </p>
        </div>

        {/* AI Classification Display */}
        {aiClassification && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-3">
              <div className="bg-blue-500 p-2 rounded-lg">
                <Train className="h-4 w-4 text-white" />
              </div>
              <div>
                <h4 className="text-sm font-medium text-blue-900">AI Classification Result</h4>
                <p className="text-sm text-blue-700 mt-1">{aiClassification}</p>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Personal Information */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
                <User className="h-4 w-4" />
                <span>Full Name *</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter your full name"
              />
            </div>
            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
                <Phone className="h-4 w-4" />
                <span>Phone Number *</span>
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="+91 XXXXX XXXXX"
              />
            </div>
            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-2">
                <Mail className="h-4 w-4" />
                <span>Email Address</span>
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="your.email@example.com"
              />
            </div>
          </div>

          {/* Complaint Details */}
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Complaint Title *</label>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Brief title describing your complaint"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category *</label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select category</option>
                  {Object.keys(categories).map(category => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Subcategory</label>
                <select
                  name="subcategory"
                  value={formData.subcategory}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={!formData.category}
                >
                  <option value="">Select subcategory</option>
                  {formData.category && categories[formData.category as keyof typeof categories]?.map(sub => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Journey Information */}
          <div className="bg-gray-50 p-6 rounded-lg">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center space-x-2">
              <Train className="h-5 w-5" />
              <span>Journey Information</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-2 relative z-50">
                <TrainSearch
                  label="Train Number & Name"
                  placeholder="e.g., 12951 or Rajdhani"
                  onSelect={(train) => {
                    handleInputChange({
                      target: { name: 'trainNumber', value: train ? train.properties.number : '' }
                    } as any);
                    handleInputChange({
                      target: { name: 'trainName', value: train ? train.properties.name : '' }
                    } as any);
                  }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Coach Number</label>
                <input
                  type="text"
                  name="coachNumber"
                  value={formData.coachNumber}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., B2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Seat/Berth Number</label>
                <input
                  type="text"
                  name="seatNumber"
                  value={formData.seatNumber}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="e.g., 45"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Journey Date</label>
                <input
                  type="date"
                  name="journeyDate"
                  value={formData.journeyDate}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <StationSearch
                  label="From Station"
                  placeholder="e.g., New Delhi"
                  onSelect={(station) => {
                    handleInputChange({
                      target: { name: 'fromStation', value: station ? station.properties.name : '' }
                    } as any);
                  }}
                />
              </div>
              <div>
                <StationSearch
                  label="To Station"
                  placeholder="e.g., Mumbai Central"
                  onSelect={(station) => {
                    handleInputChange({
                      target: { name: 'toStation', value: station ? station.properties.name : '' }
                    } as any);
                  }}
                />
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Detailed Description *
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              required
              rows={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Please provide detailed information about your complaint. Include specific incidents, times, and any other relevant details that will help us resolve your issue quickly."
            />
          </div>

          {/* File Upload (Multimodal) */}
          <div
            className={`border-2 border-dashed rounded-lg p-6 transition-colors relative ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 bg-gray-50'
              }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              type="file"
              id="file-upload"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={handleFileInput}
              accept="image/*,video/*,audio/*,.pdf"
            />

            {uploadedFile ? (
              <div className="flex flex-col items-center">
                {previewUrl ? (
                  <img src={previewUrl} alt="Preview" className="h-32 object-cover rounded mb-4 shadow-sm" />
                ) : (
                  <div className="bg-blue-100 p-4 rounded-full mb-4">
                    <Upload className="h-8 w-8 text-blue-600" />
                  </div>
                )}
                <p className="font-medium text-gray-900">{uploadedFile.name}</p>
                <p className="text-sm text-gray-500">{(uploadedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    removeFile();
                  }}
                  className="mt-3 text-red-600 text-sm font-medium hover:text-red-800 relative z-10"
                >
                  Remove File
                </button>
              </div>
            ) : (
              <div className="text-center">
                <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="font-medium text-gray-900 mb-1">
                  Drag and drop to upload media
                </p>
                <p className="text-sm text-gray-500 mb-2">
                  or click to select a file
                </p>
                <p className="text-xs text-gray-400">
                  <span className="font-semibold text-blue-600">Smart Analysis Ready:</span> We automatically analyze Images, Video, and Voice (Audio) uploads to detect issues! (Max 50MB)
                </p>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-6 border-t border-gray-200">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Processing with AI...</span>
                </>
              ) : (
                <>
                  <Send className="h-5 w-5" />
                  <span>Submit Complaint</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ComplaintForm;
