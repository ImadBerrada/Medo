'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { Shield, CheckCircle, XCircle, Clock, Upload, FileText, User, Building, GraduationCap } from 'lucide-react'
import Link from 'next/link'

interface VerificationStatus {
  status: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED'
  submittedAt?: string
  approvedAt?: string
  rejectedAt?: string
  notes?: string
}

interface VerificationForm {
  licenseNumber: string
  licenseState: string
  licenseExpiry: string
  medicalSchool: string
  graduationYear: string
  residencyProgram: string
  boardCertifications: string[]
  currentInstitution: string
  institutionAddress: string
  professionalReferences: { name: string; email: string; institution: string }[]
  additionalDocuments: string[]
}

export default function VerificationPage() {
  const { data: session, status } = useSession()
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState<VerificationForm>({
    licenseNumber: '',
    licenseState: '',
    licenseExpiry: '',
    medicalSchool: '',
    graduationYear: '',
    residencyProgram: '',
    boardCertifications: [],
    currentInstitution: '',
    institutionAddress: '',
    professionalReferences: [{ name: '', email: '', institution: '' }],
    additionalDocuments: []
  })

  const fetchVerificationStatus = async () => {
    try {
      const response = await fetch('/api/verification')
      if (response.ok) {
        const data = await response.json()
        setVerificationStatus(data)
      }
    } catch (error) {
      console.error('Error fetching verification status:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)

    try {
      const response = await fetch('/api/verification', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })

      if (response.ok) {
        await fetchVerificationStatus()
        setShowForm(false)
        alert('Verification request submitted successfully!')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to submit verification request')
      }
    } catch (error) {
      console.error('Error submitting verification:', error)
      alert('Failed to submit verification request')
    } finally {
      setSubmitting(false)
    }
  }

  const addReference = () => {
    setFormData(prev => ({
      ...prev,
      professionalReferences: [...prev.professionalReferences, { name: '', email: '', institution: '' }]
    }))
  }

  const removeReference = (index: number) => {
    setFormData(prev => ({
      ...prev,
      professionalReferences: prev.professionalReferences.filter((_, i) => i !== index)
    }))
  }

  const updateReference = (index: number, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      professionalReferences: prev.professionalReferences.map((ref, i) => 
        i === index ? { ...ref, [field]: value } : ref
      )
    }))
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'VERIFIED':
        return <CheckCircle className="h-8 w-8 text-green-500" />
      case 'PENDING':
        return <Clock className="h-8 w-8 text-yellow-500" />
      case 'REJECTED':
        return <XCircle className="h-8 w-8 text-red-500" />
      default:
        return <Shield className="h-8 w-8 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'VERIFIED':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'PENDING':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      case 'REJECTED':
        return 'text-red-600 bg-red-50 border-red-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  useEffect(() => {
    if (session) {
      fetchVerificationStatus()
    }
  }, [session])

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading verification status...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Shield className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Sign In Required</h1>
          <p className="text-gray-600 mb-6">Please sign in to access verification.</p>
          <Link href="/auth/signin" className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors">
            Sign In
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center space-x-4">
            {getStatusIcon(verificationStatus?.status || 'UNVERIFIED')}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Medical Verification</h1>
              <p className="text-gray-600">
                Verify your medical credentials to build trust with other professionals
              </p>
            </div>
          </div>
        </div>

        {/* Status Card */}
        <div className={`rounded-lg border-2 p-6 mb-6 ${getStatusColor(verificationStatus?.status || 'UNVERIFIED')}`}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold mb-2">
                Status: {verificationStatus?.status || 'UNVERIFIED'}
              </h2>
              {verificationStatus?.status === 'VERIFIED' && verificationStatus.approvedAt && (
                <p className="text-sm">
                  Verified on {new Date(verificationStatus.approvedAt).toLocaleDateString()}
                </p>
              )}
              {verificationStatus?.status === 'PENDING' && verificationStatus.submittedAt && (
                <p className="text-sm">
                  Submitted on {new Date(verificationStatus.submittedAt).toLocaleDateString()}
                </p>
              )}
              {verificationStatus?.status === 'REJECTED' && (
                <div>
                  {verificationStatus.rejectedAt && (
                    <p className="text-sm mb-2">
                      Rejected on {new Date(verificationStatus.rejectedAt).toLocaleDateString()}
                    </p>
                  )}
                  {verificationStatus.notes && (
                    <p className="text-sm font-medium">Reason: {verificationStatus.notes}</p>
                  )}
                </div>
              )}
            </div>
            {(verificationStatus?.status === 'UNVERIFIED' || verificationStatus?.status === 'REJECTED') && (
              <button
                onClick={() => setShowForm(true)}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                {verificationStatus?.status === 'REJECTED' ? 'Resubmit' : 'Start Verification'}
              </button>
            )}
          </div>
        </div>

        {/* Benefits */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Benefits of Verification</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
              <div>
                <h4 className="font-medium text-gray-900">Enhanced Trust</h4>
                <p className="text-sm text-gray-600">Build credibility with verified credentials</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
              <div>
                <h4 className="font-medium text-gray-900">Priority Connections</h4>
                <p className="text-sm text-gray-600">Get priority in search results and suggestions</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
              <div>
                <h4 className="font-medium text-gray-900">Verified Badge</h4>
                <p className="text-sm text-gray-600">Display verification badge on your profile</p>
              </div>
            </div>
            <div className="flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
              <div>
                <h4 className="font-medium text-gray-900">Professional Network</h4>
                <p className="text-sm text-gray-600">Connect with other verified professionals</p>
              </div>
            </div>
          </div>
        </div>

        {/* Verification Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900">Submit Verification Request</h3>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Medical License */}
              <div className="border-b border-gray-200 pb-6">
                <h4 className="text-md font-medium text-gray-900 mb-4 flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  Medical License Information
                </h4>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      License Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.licenseNumber}
                      onChange={(e) => setFormData(prev => ({ ...prev, licenseNumber: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      License State *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.licenseState}
                      onChange={(e) => setFormData(prev => ({ ...prev, licenseState: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      License Expiry Date
                    </label>
                    <input
                      type="date"
                      value={formData.licenseExpiry}
                      onChange={(e) => setFormData(prev => ({ ...prev, licenseExpiry: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Education */}
              <div className="border-b border-gray-200 pb-6">
                <h4 className="text-md font-medium text-gray-900 mb-4 flex items-center">
                  <GraduationCap className="h-5 w-5 mr-2" />
                  Education & Training
                </h4>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Medical School *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.medicalSchool}
                      onChange={(e) => setFormData(prev => ({ ...prev, medicalSchool: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Graduation Year *
                    </label>
                    <input
                      type="number"
                      required
                      min="1950"
                      max={new Date().getFullYear()}
                      value={formData.graduationYear}
                      onChange={(e) => setFormData(prev => ({ ...prev, graduationYear: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Residency Program
                    </label>
                    <input
                      type="text"
                      value={formData.residencyProgram}
                      onChange={(e) => setFormData(prev => ({ ...prev, residencyProgram: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Current Institution */}
              <div className="border-b border-gray-200 pb-6">
                <h4 className="text-md font-medium text-gray-900 mb-4 flex items-center">
                  <Building className="h-5 w-5 mr-2" />
                  Current Institution
                </h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Institution Name
                    </label>
                    <input
                      type="text"
                      value={formData.currentInstitution}
                      onChange={(e) => setFormData(prev => ({ ...prev, currentInstitution: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Institution Address
                    </label>
                    <textarea
                      rows={3}
                      value={formData.institutionAddress}
                      onChange={(e) => setFormData(prev => ({ ...prev, institutionAddress: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Professional References */}
              <div>
                <h4 className="text-md font-medium text-gray-900 mb-4 flex items-center">
                  <User className="h-5 w-5 mr-2" />
                  Professional References
                </h4>
                {formData.professionalReferences.map((ref, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center justify-between mb-3">
                      <h5 className="font-medium text-gray-900">Reference {index + 1}</h5>
                      {formData.professionalReferences.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeReference(index)}
                          className="text-red-600 hover:text-red-800 text-sm"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="grid md:grid-cols-3 gap-3">
                      <input
                        type="text"
                        placeholder="Name"
                        value={ref.name}
                        onChange={(e) => updateReference(index, 'name', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      <input
                        type="email"
                        placeholder="Email"
                        value={ref.email}
                        onChange={(e) => updateReference(index, 'email', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                      <input
                        type="text"
                        placeholder="Institution"
                        value={ref.institution}
                        onChange={(e) => updateReference(index, 'institution', e.target.value)}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addReference}
                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                >
                  + Add Another Reference
                </button>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? 'Submitting...' : 'Submit for Review'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}