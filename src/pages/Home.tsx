import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import {
  Search,
  FileText,
  Upload,
  Trash2,
  ChevronRight,
  ChevronLeft,
  X,
  Loader2,
  AlertCircle,
  Brain,
  Database
} from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'

// Agent and RAG IDs from workflow.json
const AGENT_ID = "6971ef5f1d92f5e2dd22c662"
const RAG_ID = "6971ef4d57f90ab8a46eaac4"

// TypeScript interfaces matching ACTUAL test response structure
interface AgentResult {
  answer: string
  sources: any[]
  confidence: number
  related_topics: string[]
  follow_up_suggestions: string[]
}

interface AgentMetadata {
  agent_name: string
  timestamp: string
  documents_searched: number
}

interface AgentResponse {
  status: 'success' | 'error'
  result: AgentResult
  metadata: AgentMetadata
}

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  response?: AgentResponse
  timestamp: Date
}

// Header Component
function AppHeader({ onManageDocuments, documentCount }: { onManageDocuments: () => void; documentCount: number }) {
  return (
    <header className="bg-[#1a365d] border-b border-blue-900 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-white p-2 rounded-lg">
            <Database className="h-6 w-6 text-[#1a365d]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Knowledge Search</h1>
            <p className="text-xs text-blue-200">Research-powered document intelligence</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-blue-800 px-3 py-1.5 rounded-lg">
            <FileText className="h-4 w-4 text-blue-200" />
            <span className="text-sm font-medium text-white">{documentCount}</span>
            <span className="text-xs text-blue-200">documents</span>
          </div>
          <Button
            onClick={onManageDocuments}
            variant="outline"
            className="bg-white text-[#1a365d] border-white hover:bg-blue-50"
          >
            <Upload className="h-4 w-4 mr-2" />
            Manage Documents
          </Button>
        </div>
      </div>
    </header>
  )
}

// Empty State Component
function EmptyState({ onUploadClick }: { onUploadClick: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12">
      <div className="bg-gray-100 rounded-full p-6 mb-6">
        <FileText className="h-16 w-16 text-gray-400" />
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">No Documents Yet</h2>
      <p className="text-gray-600 mb-6 max-w-md">
        Upload PDF documents to start searching and discovering insights from your knowledge base.
      </p>
      <Button
        onClick={onUploadClick}
        size="lg"
        className="bg-[#1a365d] hover:bg-[#2d4a7c] text-white"
      >
        <Upload className="h-5 w-5 mr-2" />
        Upload Your First Document
      </Button>
    </div>
  )
}

// Message Bubble Component
function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="flex justify-end mb-4">
        <div className="bg-[#1a365d] text-white px-4 py-3 rounded-lg max-w-2xl">
          <p className="text-sm">{message.content}</p>
        </div>
      </div>
    )
  }

  const response = message.response

  return (
    <div className="flex justify-start mb-6">
      <div className="max-w-3xl w-full">
        <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
          {response && (
            <>
              {/* Status and Confidence */}
              <div className="flex items-center gap-2 mb-3">
                <Badge variant={response.status === 'success' ? 'default' : 'secondary'} className="text-xs">
                  {response.status === 'success' ? 'Success' : 'No Results'}
                </Badge>
                {response.result.confidence > 0 && (
                  <div className="flex items-center gap-2 ml-auto">
                    <span className="text-xs text-gray-500">Confidence:</span>
                    <div className="w-24 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-[#1a365d] h-2 rounded-full"
                        style={{ width: `${response.result.confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-gray-700">
                      {Math.round(response.result.confidence * 100)}%
                    </span>
                  </div>
                )}
              </div>

              {/* Answer */}
              <div className="prose prose-sm max-w-none mb-4">
                <p className="text-gray-800 leading-relaxed">{response.result.answer}</p>
              </div>

              {/* Sources */}
              {response.result.sources && response.result.sources.length > 0 && (
                <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-100">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="h-4 w-4 text-blue-700" />
                    <span className="text-xs font-semibold text-blue-900">
                      {response.result.sources.length} Sources
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {response.result.sources.map((source, idx) => (
                      <Badge key={idx} variant="outline" className="text-xs bg-white">
                        Source {idx + 1}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Related Topics */}
              {response.result.related_topics && response.result.related_topics.length > 0 && (
                <div className="mb-4">
                  <span className="text-xs font-semibold text-gray-700 mb-2 block">Related Topics:</span>
                  <div className="flex flex-wrap gap-2">
                    {response.result.related_topics.map((topic, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs">
                        {topic}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Follow-up Suggestions */}
              {response.result.follow_up_suggestions && response.result.follow_up_suggestions.length > 0 && (
                <div className="pt-3 border-t border-gray-200">
                  <span className="text-xs font-semibold text-gray-700 mb-2 block">Suggested Follow-ups:</span>
                  <div className="space-y-1">
                    {response.result.follow_up_suggestions.map((suggestion, idx) => (
                      <div key={idx} className="text-xs text-gray-600 flex items-start gap-2">
                        <ChevronRight className="h-3 w-3 mt-0.5 text-gray-400 flex-shrink-0" />
                        <span>{suggestion}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Metadata */}
              {response.metadata && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-4 text-xs text-gray-500">
                    <span>Documents searched: {response.metadata.documents_searched}</span>
                    <span>•</span>
                    <span>{new Date(response.metadata.timestamp).toLocaleTimeString()}</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// Sidebar Component
function SourcesSidebar({ messages, isOpen, onToggle }: {
  messages: Message[];
  isOpen: boolean;
  onToggle: () => void
}) {
  const latestAssistantMessage = [...messages].reverse().find(m => m.role === 'assistant')
  const sources = latestAssistantMessage?.response?.result?.sources || []

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={onToggle}
        className="fixed right-0 top-1/2 -translate-y-1/2 bg-[#1a365d] text-white p-2 rounded-l-lg shadow-lg z-10 hover:bg-[#2d4a7c]"
      >
        {isOpen ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
      </button>

      {/* Sidebar Panel */}
      <div
        className={`fixed right-0 top-[73px] bottom-0 w-80 bg-white border-l border-gray-200 shadow-lg transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-gray-200 bg-gray-50">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Source References
          </h3>
        </div>
        <ScrollArea className="h-[calc(100vh-145px)]">
          <div className="p-4 space-y-3">
            {sources.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">
                No sources available. Ask a question to see references.
              </p>
            ) : (
              sources.map((source, idx) => (
                <Card key={idx} className="border-gray-200">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-gray-900">
                      Source {idx + 1}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-gray-600">
                      {typeof source === 'string' ? source : JSON.stringify(source)}
                    </p>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </ScrollArea>
      </div>
    </>
  )
}

// Main Home Component
export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [showDocumentModal, setShowDocumentModal] = useState(false)
  const [documentCount, setDocumentCount] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [sessionId] = useState(`session_${Date.now()}`)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || loading) return

    const userMessage: Message = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: inputValue,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInputValue('')
    setLoading(true)

    try {
      const result = await callAIAgent(inputValue, AGENT_ID, {
        session_id: sessionId
      })

      const assistantMessage: Message = {
        id: `assistant_${Date.now()}`,
        role: 'assistant',
        content: result.response?.result?.answer || 'No response received',
        response: result.response as AgentResponse,
        timestamp: new Date()
      }

      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      const errorMessage: Message = {
        id: `error_${Date.now()}`,
        role: 'assistant',
        content: 'An error occurred while processing your request. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const handleFollowUpClick = (suggestion: string) => {
    setInputValue(suggestion)
  }

  const handleUploadSuccess = () => {
    setDocumentCount(prev => prev + 1)
  }

  const handleDeleteSuccess = () => {
    setDocumentCount(prev => Math.max(0, prev - 1))
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <AppHeader
        onManageDocuments={() => setShowDocumentModal(true)}
        documentCount={documentCount}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full px-4 py-6">
        {messages.length === 0 && documentCount === 0 ? (
          <EmptyState onUploadClick={() => setShowDocumentModal(true)} />
        ) : (
          <>
            {/* Chat Messages */}
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-4 pb-4">
                {messages.length === 0 && documentCount > 0 && (
                  <div className="text-center py-12">
                    <Brain className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">Ready to Search</h3>
                    <p className="text-sm text-gray-500">
                      Ask anything about your {documentCount} uploaded document{documentCount !== 1 ? 's' : ''}
                    </p>
                  </div>
                )}
                {messages.map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))}
                {loading && (
                  <div className="flex justify-start mb-4">
                    <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
                      <div className="flex items-center gap-3">
                        <Loader2 className="h-4 w-4 animate-spin text-[#1a365d]" />
                        <span className="text-sm text-gray-600">Searching knowledge base...</span>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Search Input */}
            <div className="mt-4 border-t border-gray-200 pt-4 bg-white rounded-lg shadow-sm p-4">
              <form onSubmit={handleSearch} className="flex gap-2">
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ask anything about your documents..."
                  className="flex-1 h-12 text-base"
                  disabled={loading}
                />
                <Button
                  type="submit"
                  disabled={loading || !inputValue.trim()}
                  className="h-12 px-6 bg-[#1a365d] hover:bg-[#2d4a7c] text-white"
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <>
                      <Search className="h-5 w-5 mr-2" />
                      Search
                    </>
                  )}
                </Button>
              </form>
            </div>
          </>
        )}
      </div>

      {/* Sources Sidebar */}
      <SourcesSidebar
        messages={messages}
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      {/* Document Management Modal */}
      <Dialog open={showDocumentModal} onOpenChange={setShowDocumentModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] p-0">
          <DialogHeader className="p-6 pb-4">
            <DialogTitle className="text-2xl font-bold text-gray-900">Document Management</DialogTitle>
            <DialogDescription className="text-gray-600">
              Upload and manage PDF documents for your knowledge base
            </DialogDescription>
          </DialogHeader>
          <Separator />
          <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
            <KnowledgeBaseUpload
              ragId={RAG_ID}
              onUploadSuccess={handleUploadSuccess}
              onDeleteSuccess={handleDeleteSuccess}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
