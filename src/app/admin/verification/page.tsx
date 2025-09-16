'use client'

import { useSession } from 'next-auth/react'
import { useEffect, useState } from 'react'
import { Shield, CheckCircle, XCircle, Clock, User, FileText, Eye, Check, X } from 'lucide-react'
import Link from 'next/link'

interface VerificationRequest {
  id: string
  userId: string
  status: 'PENDING' | 'VERIFIED' | 'REJECTED'
  licenseNumber: string
  licenseState: string
  licenseExpiry?: string
  medicalSchool: string
  graduationYear: string
  residencyProgram?: string
  boardCertifications: string[]
  currentInstitution?: string
  institutionAddress?: string
  professionalReferences: { name: string; email: string; institution: string }[]
  additionalDocuments: string[]
  submittedAt: string
  reviewedAt?: string
  reviewedBy?: string
  notes?: string
  user: {
    name: string
    email: string
    image?: string
  }
}

export default function AdminVerificationPage() {
  const { data: session, status } = useSession()
  const [requests, setRequests] = useState<VerificationRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedRequest, setSelectedRequest] = useState<VerificationRequest | null>(null)
  const [reviewNotes, setReviewNotes] = useState('')
  const [processing, setProcessing] = useState(false)
  const [filter, setFilter] = useState<'all' | 'pending' | 'verified' | 'rejected'>('pending')

  const fetchRequests = async () => {
    try {
      const response = await fetch('/api/admin/verification')
      if (response.ok) {
        const data = await response.json()
        setRequests(data)
      }
    } catch (error) {
      console.error('Error fetching verification requests:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleReview = async (requestId: string, status: 'VERIFIED' | 'REJECTED') => {
    setProcessing(true)
    try {
      const response = await fetch('/api/verification', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          requestId,
          status,
          notes: reviewNotes
        })
      })

      if (response.ok) {
        await fetchRequests()
        setSelectedRequest(null)
        setReviewNotes('')
        alert(`Request ${status.toLowerCase()} successfully!`)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to update request')
      }
    } catch (error) {
      console.error('Error updating request:', error)
      alert('Failed to update request')
    } finally {
      setProcessing(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'VERIFIED':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'PENDING':
        return <Clock className="h-5 w-5 text-yellow-500" />
      case 'REJECTED':
        return <XCircle className="h-5 w-5 text-red-500" />
      default:
        return <Shield className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'VERIFIED':
        return 'text-green-600 bg-green-50'
      case 'PENDING':
        return 'text-yellow-600 bg-yellow-50'
      case 'REJECTED':
        return 'text-red-600 bg-red-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  const filteredRequests = requests.filter(request => {
    if (filter === 'all') return true
    return request.status.toLowerCase() === filter
  })

  useEffect(() => {
    if (session) {
      fetchRequests()
    }
  }, [session])

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading verification requests...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Shield className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h1>
          <p className="text-gray-600 mb-6">Admin access required.</p>
          <Link href="/" className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors">
            Go Home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Shield className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Verification Management</h1>
                <p className="text-gray-600">Review and manage medical verification requests</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as 'all' | 'pending' | 'verified' | 'rejected')}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="all">All Requests</option>
                <option value="pending">Pending</option>
                <option value="verified">Verified</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileText className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Requests</p>
                <p className="text-2xl font-bold text-gray-900">{requests.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="h-6 w-6 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-gray-900">
                  {requests.filter(r => r.status === 'PENDING').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Verified</p>
                <p className="text-2xl font-bold text-gray-900">
                  {requests.filter(r => r.status === 'VERIFIED').length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center">
              <div className="p-2 bg-red-100 rounded-lg">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Rejected</p>
                <p className="text-2xl font-bold text-gray-900">
                  {requests.filter(r => r.status === 'REJECTED').length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Requests List */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              Verification Requests ({filteredRequests.length})
            </h2>
          </div>
          <div className="divide-y divide-gray-200">
            {filteredRequests.length === 0 ? (
              <div className="p-8 text-center">
                <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No verification requests found.</p>
              </div>
            ) : (
              filteredRequests.map((request) => (
                <div key={request.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        {request.user.image ? (
                          <img
                            src={request.user.image}
                            alt={request.user.name}
                            className="h-10 w-10 rounded-full"
                          />
                        ) : (
                          <div className="h-10 w-10 bg-gray-300 rounded-full flex items-center justify-center">
                            <User className="h-6 w-6 text-gray-600" />
                          </div>
                        )}
                      </div>
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">{request.user.name}</h3>
                        <p className="text-sm text-gray-600">{request.user.email}</p>
                        <div className="flex items-center space-x-4 mt-1">
                          <span className="text-sm text-gray-500">
                            License: {request.licenseNumber} ({request.licenseState})
                          </span>
                          <span className="text-sm text-gray-500">
                            {request.medicalSchool} ({request.graduationYear})
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(request.status)}`}>
                        <div className="flex items-center space-x-1">
                          {getStatusIcon(request.status)}
                          <span>{request.status}</span>
                        </div>
                      </div>
                      <div className="text-sm text-gray-500">
                        {new Date(request.submittedAt).toLocaleDateString()}
                      </div>
                      <button
                        onClick={() => setSelectedRequest(request)}
                        className="flex items-center space-x-1 text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        <Eye className="h-4 w-4" />
                        <span>Review</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Review Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">Review Verification Request</h2>
                <button
                  onClick={() => setSelectedRequest(null)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-6">
              {/* User Info */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-3">Applicant Information</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Name</label>
                    <p className="text-gray-900">{selectedRequest.user.name}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Email</label>
                    <p className="text-gray-900">{selectedRequest.user.email}</p>
                  </div>
                </div>
              </div>

              {/* License Info */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Medical License</h3>
                <div className="grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">License Number</label>
                    <p className="text-gray-900">{selectedRequest.licenseNumber}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">State</label>
                    <p className="text-gray-900">{selectedRequest.licenseState}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Expiry Date</label>
                    <p className="text-gray-900">
                      {selectedRequest.licenseExpiry 
                        ? new Date(selectedRequest.licenseExpiry).toLocaleDateString()
                        : 'Not provided'
                      }
                    </p>
                  </div>
                </div>
              </div>

              {/* Education */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Education & Training</h3>
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Medical School</label>
                    <p className="text-gray-900">{selectedRequest.medicalSchool}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Graduation Year</label>
                    <p className="text-gray-900">{selectedRequest.graduationYear}</p>
                  </div>
                  {selectedRequest.residencyProgram && (
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700">Residency Program</label>
                      <p className="text-gray-900">{selectedRequest.residencyProgram}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Current Institution */}
              {selectedRequest.currentInstitution && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">Current Institution</h3>
                  <div className="space-y-2">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">Institution</label>
                      <p className="text-gray-900">{selectedRequest.currentInstitution}</p>
                    </div>
                    {selectedRequest.institutionAddress && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700">Address</label>
                        <p className="text-gray-900">{selectedRequest.institutionAddress}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Professional References */}
              {selectedRequest.professionalReferences.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">Professional References</h3>
                  <div className="space-y-3">
                    {selectedRequest.professionalReferences.map((ref, index) => (
                      <div key={index} className="border border-gray-200 rounded-lg p-3">
                        <div className="grid md:grid-cols-3 gap-2">
                          <div>
                            <label className="block text-xs font-medium text-gray-700">Name</label>
                            <p className="text-sm text-gray-900">{ref.name || 'Not provided'}</p>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700">Email</label>
                            <p className="text-sm text-gray-900">{ref.email || 'Not provided'}</p>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700">Institution</label>
                            <p className="text-sm text-gray-900">{ref.institution || 'Not provided'}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Review Notes */}
              {selectedRequest.status === 'PENDING' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Review Notes (Optional)
                  </label>
                  <textarea
                    rows={4}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Add notes about your decision..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              )}

              {/* Existing Notes */}
              {selectedRequest.notes && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Previous Review Notes
                  </label>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <p className="text-gray-900">{selectedRequest.notes}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            {selectedRequest.status === 'PENDING' && (
              <div className="p-6 border-t border-gray-200 bg-gray-50">
                <div className="flex justify-end space-x-4">
                  <button
                    onClick={() => setSelectedRequest(null)}
                    className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleReview(selectedRequest.id, 'REJECTED')}
                    disabled={processing}
                    className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  >
                    <X className="h-4 w-4" />
                    <span>{processing ? 'Processing...' : 'Reject'}</span>
                  </button>
                  <button
                    onClick={() => handleReview(selectedRequest.id, 'VERIFIED')}
                    disabled={processing}
                    className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  >
                    <Check className="h-4 w-4" />
                    <span>{processing ? 'Processing...' : 'Approve'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}