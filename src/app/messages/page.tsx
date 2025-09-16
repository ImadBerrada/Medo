'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useRef } from 'react'
import { Send, Search, MoreVertical, Phone, Video, Info, Check, CheckCheck } from 'lucide-react'
import { formatTimeAgo } from '@/lib/utils'

interface Message {
  id: string
  content: string
  senderId: string
  receiverId: string
  createdAt: string
  read: boolean
}

interface Conversation {
  id: string
  participant: {
    id: string
    name: string
    profession: string
    specialty?: string
    image?: string
    isOnline: boolean
  }
  lastMessage?: {
    content: string
    createdAt: string
    senderId: string
  }
  unreadCount: number
}

interface Connection {
  id: string
  name: string
  profession: string
  specialty?: string
  institution?: string
  location?: string
  image?: string
  status: string
  connectedAt: string
}

export default function Messages() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [connections, setConnections] = useState<Connection[]>([])
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [showConnections, setShowConnections] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  useEffect(() => {
    if (session?.user) {
      fetchConversations()
      fetchConnections()
      
      // Set up polling for real-time updates
      const pollInterval = setInterval(() => {
        fetchConversations()
        if (selectedConversation) {
          fetchMessages(selectedConversation)
        }
        
        // Refresh conversations to get the latest state
        setTimeout(() => {
          fetchConversations()
        }, 500)
      }, 3000) // Poll every 3 seconds
      
      return () => clearInterval(pollInterval)
    }
  }, [session, selectedConversation])

  useEffect(() => {
    if (selectedConversation) {
      fetchMessages(selectedConversation)
    }
  }, [selectedConversation])

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const fetchConversations = async () => {
    try {
      const response = await fetch(`/api/messages?search=${encodeURIComponent(searchQuery)}`)
      if (response.ok) {
        const data = await response.json()
        setConversations(data)
        if (data.length > 0 && !selectedConversation) {
          setSelectedConversation(data[0].id)
        }
      } else {
        console.error('Failed to fetch conversations')
        setConversations([])
      }
    } catch (error) {
      console.error('Error fetching conversations:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchConnections = async () => {
    try {
      const response = await fetch('/api/connections?type=connections')
      if (response.ok) {
        const data = await response.json()
        setConnections(data)
      } else {
        console.error('Failed to fetch connections')
        setConnections([])
      }
    } catch (error) {
      console.error('Error fetching connections:', error)
    }
  }

  const fetchMessages = async (conversationId: string) => {
    try {
      const response = await fetch(`/api/messages?with=${conversationId}`)
      if (response.ok) {
        const data = await response.json()
        setMessages(data)
        
        // Mark messages as read
        await fetch('/api/messages', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ senderId: conversationId })
        })
      } else {
        console.error('Failed to fetch messages')
        setMessages([])
      }
    } catch (error) {
      console.error('Error fetching messages:', error)
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMessage.trim() || !selectedConversation) return

    setIsSending(true)
    const messageContent = newMessage
    setNewMessage('') // Clear input immediately for better UX
    
    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          receiverId: selectedConversation,
          content: messageContent
        })
      })
      
      if (response.ok) {
        const newMessageData = await response.json()
        setMessages([...messages, newMessageData])
        
        // Check if this is a new conversation (messaging a connection)
        const existingConv = conversations.find(conv => conv.id === selectedConversation)
        if (!existingConv) {
          // Find the connection and create a new conversation entry
          const connection = connections.find(conn => conn.id === selectedConversation)
          if (connection) {
            const newConversation: Conversation = {
              id: selectedConversation,
              participant: {
                id: connection.id,
                name: connection.name,
                profession: connection.profession,
                specialty: connection.specialty,
                image: connection.image,
                isOnline: false
              },
              lastMessage: {
                content: messageContent,
                createdAt: newMessageData.createdAt,
                senderId: session?.user?.id || 'current-user'
              },
              unreadCount: 0
            }
            setConversations([newConversation, ...conversations])
          }
        } else {
          // Update existing conversation's last message and move to top
          const updatedConversations = conversations.map(conv => {
            if (conv.id === selectedConversation) {
              return {
                ...conv,
                lastMessage: {
                  content: messageContent,
                  createdAt: newMessageData.createdAt,
                  senderId: session?.user?.id || 'current-user'
                },
                unreadCount: 0 // Reset unread count for current user
              }
            }
            return conv
          })
          
          // Move the updated conversation to the top
          const updatedConv = updatedConversations.find(conv => conv.id === selectedConversation)
          const otherConvs = updatedConversations.filter(conv => conv.id !== selectedConversation)
          if (updatedConv) {
            setConversations([updatedConv, ...otherConvs])
          }
        }
      } else {
        console.error('Failed to send message')
        setNewMessage(messageContent) // Restore message on error
      }
    } catch (error) {
      console.error('Error sending message:', error)
      setNewMessage(messageContent) // Restore message on error
    } finally {
      setIsSending(false)
    }
  }

  const startConversation = async (connectionId: string) => {
    try {
      // Check if conversation already exists
      const existingConv = conversations.find(conv => conv.participant.id === connectionId)
      if (existingConv) {
        setSelectedConversation(existingConv.id)
        setShowConnections(false)
        return
      }

      // Create new conversation by selecting the connection
      setSelectedConversation(connectionId)
      setMessages([])
      setShowConnections(false)
    } catch (error) {
      console.error('Error starting conversation:', error)
    }
  }

  const getProfessionDisplay = (profession: string) => {
    const professionMap: { [key: string]: string } = {
      'DOCTOR': 'Doctor',
      'NURSE': 'Nurse',
      'PHARMACIST': 'Pharmacist',
      'MEDICAL_STUDENT': 'Medical Student',
      'NURSING_STUDENT': 'Nursing Student',
      'PHARMACY_STUDENT': 'Pharmacy Student',
      'RESEARCHER': 'Medical Researcher',
      'TECHNICIAN': 'Medical Technician',
      'THERAPIST': 'Therapist',
      'OTHER': 'Healthcare Professional'
    }
    return professionMap[profession] || profession
  }

  const filteredConversations = conversations.filter(conversation =>
    conversation.participant.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conversation.participant.profession.toLowerCase().includes(searchQuery.toLowerCase()) ||
    conversation.participant.specialty?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const selectedConv = conversations.find(c => c.id === selectedConversation)
  const selectedConnection = connections.find(c => c.id === selectedConversation)
  const chatParticipant = selectedConv?.participant || (selectedConnection ? {
    id: selectedConnection.id,
    name: selectedConnection.name,
    profession: selectedConnection.profession,
    specialty: selectedConnection.specialty,
    image: selectedConnection.image,
    isOnline: false
  } : null)

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-600"></div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="h-screen flex flex-col md:flex-row bg-gray-50">
      {/* Conversations Sidebar */}
      <div className={`${chatParticipant ? 'hidden md:flex' : 'flex'} w-full md:w-1/3 bg-white border-r md:border-r border-b md:border-b-0 border-gray-200 flex-col`}>
        {/* Header */}
        <div className="p-3 md:p-4 bg-white border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-lg md:text-xl font-semibold text-gray-900">{showConnections ? 'Connections' : 'Messages'}</h1>
            <div className="flex items-center space-x-2">
              {chatParticipant && (
                <button
                  onClick={() => setSelectedConversation(null)}
                  className="md:hidden p-2 text-gray-500 hover:text-gray-700"
                >
                  ←
                </button>
              )}
              <button
                onClick={() => setShowConnections(!showConnections)}
                className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors"
              >
                <Send className="h-4 w-4 text-gray-600" />
              </button>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-300 focus:border-gray-300 text-sm"
            />
          </div>
        </div>

        {/* Conversations/Connections List */}
        <div className="flex-1 overflow-y-auto">
          {showConnections ? (
            connections.length > 0 ? (
              connections.map((connection) => (
                <div
                  key={connection.id}
                  onClick={() => startConversation(connection.id)}
                  className="p-3 border-b border-gray-100 cursor-pointer transition-colors hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-2 md:space-x-3">
                    <div className="relative">
                      <button
                      onClick={() => setSelectedConversation(null)}
                      className="md:hidden p-1 text-gray-500 hover:text-gray-700 mr-2"
                    >
                      ←
                    </button>
                    <div className="w-8 h-8 md:w-10 md:h-10 bg-gray-600 rounded-full flex items-center justify-center text-white font-medium text-xs md:text-sm">
                        {connection.image ? (
                          <img src={connection.image} alt={connection.name} className="w-full h-full rounded-full object-cover" />
                        ) : (
                          connection.name.charAt(0).toUpperCase()
                        )}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="font-medium text-sm text-gray-900 truncate">{connection.name}</p>
                      </div>
                      <p className="text-xs text-gray-600 truncate">{getProfessionDisplay(connection.profession)}</p>
                      {connection.specialty && (
                        <p className="text-xs text-gray-500 truncate">{connection.specialty}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Send className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-sm font-medium text-gray-900 mb-2">No connections yet</h3>
                <p className="text-xs text-gray-600">Connect with other healthcare professionals to start messaging.</p>
              </div>
            )
          ) : filteredConversations.length > 0 ? (
            filteredConversations.map((conversation) => (
              <div
                key={conversation.id}
                onClick={() => setSelectedConversation(conversation.id)}
                className={`p-3 border-b border-gray-100 cursor-pointer transition-colors hover:bg-gray-50 ${
                  selectedConversation === conversation.id
                    ? 'bg-gray-50 border-l-2 border-l-gray-900'
                    : ''
                }`}
              >
                <div className="flex items-center space-x-2 md:space-x-3">
                  <div className="relative">
                    <button
                      onClick={() => setSelectedConversation(null)}
                      className="md:hidden p-1 text-gray-500 hover:text-gray-700 mr-1"
                    >
                      ←
                    </button>
                    <div className="w-8 h-8 md:w-10 md:h-10 bg-gray-600 rounded-full flex items-center justify-center text-white font-medium text-xs md:text-sm">
                      {conversation.participant.image ? (
                        <img
                          src={conversation.participant.image}
                          alt={conversation.participant.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        conversation.participant.name.charAt(0).toUpperCase()
                      )}
                    </div>
                    {conversation.participant.isOnline && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h3 className="font-medium text-gray-900 truncate text-sm">
                        {conversation.participant.name}
                      </h3>
                      {conversation.lastMessage && (
                        <span className="text-xs text-gray-500">
                          {formatTimeAgo(conversation.lastMessage.createdAt)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-gray-600 truncate text-xs">
                        {conversation.lastMessage?.content || 'No messages yet'}
                      </p>
                    </div>
                    <div className="mt-1 flex items-center space-x-2">
                      <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded text-xs">
                        {getProfessionDisplay(conversation.participant.profession)}
                      </span>
                    </div>
                  </div>
                  {conversation.unreadCount > 0 && (
                    <div className="bg-gray-900 text-white text-xs font-medium px-2 py-0.5 rounded-full">
                      {conversation.unreadCount}
                    </div>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="text-center">
                <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Search className="h-6 w-6 text-gray-500" />
                </div>
                <p className="text-gray-500 text-sm font-medium">No conversations found</p>
                <p className="text-gray-400 text-xs mt-1">Try adjusting your search terms</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className={`${chatParticipant ? 'flex' : 'hidden md:flex'} flex-1 flex-col`}>
        {chatParticipant ? (
          <>
            {/* Chat Header */}
            <div className="p-3 md:p-4 border-b border-gray-200 bg-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center text-white font-medium text-sm">
                      {chatParticipant.image ? (
                        <img
                          src={chatParticipant.image}
                          alt={chatParticipant.name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        chatParticipant.name.charAt(0).toUpperCase()
                      )}
                    </div>
                    {chatParticipant.isOnline && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold text-gray-900 text-sm md:text-base truncate">{chatParticipant.name}</h2>
                    <p className="text-xs text-gray-600 truncate">
                      {getProfessionDisplay(chatParticipant.profession)}
                      {chatParticipant.specialty && ` - ${chatParticipant.specialty}`}
                    </p>
                    <div className={`text-xs flex items-center space-x-1 ${
                      chatParticipant.isOnline ? 'text-green-600' : 'text-gray-500'
                    }`}>
                      <div className={`w-2 h-2 rounded-full ${
                        chatParticipant.isOnline ? 'bg-green-500' : 'bg-gray-400'
                      }`}></div>
                      <span>{chatParticipant.isOnline ? 'Online' : 'Offline'}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-1">
                  <button className="p-3 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200 hover:shadow-md group">
                    <Phone className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  </button>
                  <button className="p-3 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-xl transition-all duration-200 hover:shadow-md group">
                    <Video className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  </button>
                  <button className="p-3 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all duration-200 hover:shadow-md group">
                    <Info className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  </button>
                  <button className="p-3 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-all duration-200 hover:shadow-md group">
                    <MoreVertical className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  </button>
                </div>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
              {messages.map((message) => {
                const isOwn = message.senderId === session?.user?.id
                return (
                  <div key={message.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-xs lg:max-w-md px-3 py-2 rounded-lg ${
                      isOwn
                        ? 'bg-gray-900 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}>
                      <p className="text-sm">{message.content}</p>
                      <div className={`flex items-center justify-between mt-1 ${
                        isOwn ? 'text-gray-300' : 'text-gray-500'
                      }`}>
                        <p className="text-xs">
                          {formatTimeAgo(message.createdAt)}
                        </p>
                        {isOwn && (
                          <div className="flex items-center ml-2">
                            {message.read ? (
                              <CheckCheck className="h-3 w-3 text-blue-400" />
                            ) : (
                              <Check className="h-3 w-3" />
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <div className="p-3 md:p-4 border-t border-gray-200 bg-white">
              <form onSubmit={handleSendMessage} className="flex space-x-2 md:space-x-3">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type your message..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-gray-400 focus:border-gray-400 bg-white text-black text-sm md:text-base"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim() || isSending}
                  className="px-3 md:px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 focus:outline-none focus:ring-1 focus:ring-gray-400 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                >
                  {isSending ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-white">
            <div className="text-center max-w-md mx-auto p-8">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Send className="h-8 w-8 text-gray-500" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Welcome to Messages</h3>
              <p className="text-gray-600 mb-6 text-sm">
                Select a conversation from the sidebar to start messaging with your colleagues and patients.
              </p>
              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex items-center justify-center space-x-4 text-xs text-gray-500">
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                    <span>Secure messaging</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                    <span>Real-time chat</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}