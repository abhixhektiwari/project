import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, X, MessageSquare } from 'lucide-react';
import { chatWithAI, Complaint } from '../utils/aiService';
import { useNotification } from '../context/NotificationContext';

interface Message {
    id: string;
    role: 'user' | 'model';
    text: string;
}

interface AIChatAssistantProps {
    complaints: Complaint[];
    setComplaints: React.Dispatch<React.SetStateAction<Complaint[]>>;
}

const AIChatAssistant: React.FC<AIChatAssistantProps> = ({ setComplaints }) => {
    const { addNotification } = useNotification();
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        {
            id: 'welcome',
            role: 'model',
            text: 'Namaste! I am the Indian Railways AI Assistant. How can I help you with your journey today?'
        }
    ]);
    const [inputMessage, setInputMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        if (isOpen) {
            scrollToBottom();
        }
    }, [messages, isOpen]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!inputMessage.trim() || isLoading) return;

        const userMsg: Message = { id: Date.now().toString(), role: 'user', text: inputMessage.trim() };
        setMessages((prev: Message[]) => [...prev, userMsg]);
        setInputMessage('');
        setIsLoading(true);

        // Format history for Gemini API
        const history = [...messages, userMsg].map(msg => ({
            role: msg.role === 'user' ? 'user' : 'model',
            parts: [{ text: msg.text }]
        }));

        try {
            const response = await chatWithAI(history);
            setMessages((prev: Message[]) => [...prev, { id: Date.now().toString(), role: 'model', text: response.text }]);

            if (response.registerComplaint) {
                const { title, description, category, trainNumber } = response.registerComplaint;
                const newId = `CH-${Math.floor(1000 + Math.random() * 9000)}`;
                const newComplaint: Complaint = {
                    id: newId,
                    title: title || 'Chat-filed Complaint',
                    description: description || 'No description provided via chat.',
                    category: category || 'Other',
                    priority: 'Medium',
                    status: 'Submitted',
                    submittedBy: 'Passenger (via Chat)',
                    trainNumber: trainNumber || 'Unknown',
                    date: new Date().toISOString().split('T')[0],
                    assignedTo: 'General Support',
                    location: 'Reported via AI Assistant'
                };

                const apiResponse = await fetch('/api/complaints', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newComplaint)
                });

                if (apiResponse.ok) {
                    setComplaints((prev: Complaint[]) => [newComplaint, ...prev]);
                    addNotification('success', 'Complaint Registered via Chat', `Your request #${newId} has been successfully filed.`);
                } else {
                    console.error('Failed to create complaint from chat via API');
                    addNotification('error', 'Error', 'Failed to save complaint to database.');
                }
            }
        } catch (error) {
            console.error("Chat error:", error);
            setMessages((prev: Message[]) => [...prev, { id: Date.now().toString(), role: 'model', text: "Sorry, I encountered an error connecting to my servers." }]);
        } finally {
            setIsLoading(false);
        }
    };

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 right-6 bg-blue-600 text-white p-4 rounded-full shadow-2xl hover:bg-blue-700 transition-all flex items-center justify-center z-50 group"
            >
                <MessageSquare className="h-6 w-6" />
                <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 ease-in-out whitespace-nowrap group-hover:ml-2 font-medium">
                    Chat with AI
                </span>
            </button>
        );
    }

    return (
        <div className="fixed bottom-6 right-6 w-96 h-[500px] bg-white rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden border border-gray-200">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-800 p-4 flex justify-between items-center text-white">
                <div className="flex items-center space-x-2">
                    <div className="bg-white/20 p-2 rounded-lg">
                        <Bot className="h-5 w-5" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-sm">Railways AI Assistant</h3>
                        <div className="flex items-center text-xs text-blue-100">
                            <span className="w-2 h-2 bg-green-400 rounded-full mr-1 animate-pulse"></span>
                            Online
                        </div>
                    </div>
                </div>
                <button onClick={() => setIsOpen(false)} className="text-white/80 hover:text-white hover:bg-white/10 p-1 rounded transition-colors">
                    <X className="h-5 w-5" />
                </button>
            </div>

            {/* Messages Array */}
            <div className="flex-1 overflow-y-auto p-4 bg-gray-50 flex flex-col space-y-4">
                {messages.map((msg: Message) => (
                    <div key={msg.id} className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex space-x-2 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : 'flex-row'}`}>

                            <div className={`flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center ${msg.role === 'user' ? 'bg-blue-100' : 'bg-gradient-to-br from-purple-100 to-blue-100 border border-blue-200'}`}>
                                {msg.role === 'user' ? <User className="h-4 w-4 text-blue-600" /> : <Bot className="h-4 w-4 text-blue-600" />}
                            </div>

                            <div className={`p-3 rounded-2xl text-sm ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none shadow-sm' : 'bg-white text-gray-800 rounded-tl-none shadow-sm border border-gray-100'}`}>
                                <p className="whitespace-pre-wrap">{msg.text}</p>
                            </div>
                        </div>
                    </div>
                ))}
                {isLoading && (
                    <div className="flex justify-start w-full">
                        <div className="flex space-x-2 max-w-[80%]">
                            <div className="flex-shrink-0 h-8 w-8 rounded-full flex items-center justify-center bg-gradient-to-br from-purple-100 to-blue-100 border border-blue-200">
                                <Bot className="h-4 w-4 text-blue-600" />
                            </div>
                            <div className="p-4 bg-white rounded-2xl rounded-tl-none shadow-sm border border-gray-100 flex space-x-2 items-center">
                                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Form */}
            <div className="p-4 bg-white border-t">
                <form onSubmit={handleSendMessage} className="flex space-x-2">
                    <input
                        type="text"
                        value={inputMessage}
                        onChange={(e) => setInputMessage(e.target.value)}
                        placeholder="Type your message..."
                        className="flex-1 bg-gray-100 text-gray-800 rounded-full px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                        disabled={isLoading}
                    />
                    <button
                        type="submit"
                        disabled={!inputMessage.trim() || isLoading}
                        className="bg-blue-600 text-white p-2 rounded-full hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
                    >
                        <Send className="h-4 w-4" />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AIChatAssistant;
