import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Thread, Reply } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { generateAnonymousId, getAvatarGradient, formatRelativeTime } from "@/lib/anonymous";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft,
  MessageSquare, 
  Eye, 
  Flag, 
  Trash2,
  KeyRound
} from "lucide-react";
import { Link } from "wouter";

const categories = [
  { id: 'general', name: 'General', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200' },
  { id: 'technology', name: 'Technology', color: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200' },
  { id: 'lifestyle', name: 'Lifestyle', color: 'bg-pink-100 dark:bg-pink-900/30 text-pink-800 dark:text-pink-200' },
  { id: 'questions', name: 'Questions', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200' },
  { id: 'random', name: 'Random', color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200' },
];

export default function ThreadDetail() {
  const [, params] = useRoute("/thread/:id");
  const threadId = params?.id;
  const { toast } = useToast();
  const [replyContent, setReplyContent] = useState('');

  // Fetch thread details
  const { data: thread, isLoading: threadLoading } = useQuery({
    queryKey: ['/api/threads', threadId],
    queryFn: async () => {
      const response = await fetch(`/api/threads/${threadId}`);
      if (!response.ok) throw new Error('Failed to fetch thread');
      return response.json() as Promise<Thread>;
    },
    enabled: !!threadId,
  });

  // Fetch replies
  const { data: replies = [], isLoading: repliesLoading } = useQuery({
    queryKey: ['/api/threads', threadId, 'replies'],
    queryFn: async () => {
      const response = await fetch(`/api/threads/${threadId}/replies`);
      if (!response.ok) throw new Error('Failed to fetch replies');
      return response.json() as Promise<Reply[]>;
    },
    enabled: !!threadId,
  });

  // Create reply mutation
  const createReplyMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest('POST', '/api/replies', {
        threadId,
        content,
        authorId: generateAnonymousId(),
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/threads', threadId, 'replies'] });
      queryClient.invalidateQueries({ queryKey: ['/api/threads', threadId] });
      setReplyContent('');
      toast({ title: "Reply posted successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to post reply", variant: "destructive" });
    },
  });

  // Delete reply mutation
  const deleteReplyMutation = useMutation({
    mutationFn: async (replyId: string) => {
      await apiRequest('DELETE', `/api/replies/${replyId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/threads', threadId, 'replies'] });
      queryClient.invalidateQueries({ queryKey: ['/api/threads', threadId] });
      toast({ title: "Reply deleted successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to delete reply", variant: "destructive" });
    },
  });

  const handlePostReply = () => {
    if (!replyContent.trim()) {
      toast({ title: "Please enter a reply", variant: "destructive" });
      return;
    }
    createReplyMutation.mutate(replyContent);
  };

  const handleDeleteReply = (replyId: string) => {
    if (confirm('Are you sure you want to delete this reply?')) {
      deleteReplyMutation.mutate(replyId);
    }
  };

  if (threadLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Card className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-8 bg-gray-200 dark:bg-slate-700 rounded w-3/4 mb-4"></div>
              <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-1/4 mb-4"></div>
              <div className="space-y-2">
                <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-full"></div>
                <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-full"></div>
                <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-2/3"></div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Card>
            <CardContent className="p-12 text-center">
              <h2 className="text-2xl font-semibold mb-2">Thread not found</h2>
              <p className="text-muted-foreground mb-4">
                The thread you're looking for doesn't exist or has been deleted.
              </p>
              <Link href="/">
                <Button>
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Forum
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const category = categories.find(c => c.id === thread.category);
  const threadAvatarGradient = getAvatarGradient(thread.authorId);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Back Button */}
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Forum
            </Button>
          </Link>
        </div>

        {/* Original Thread */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center space-x-3 mb-4">
              <Badge className={category?.color}>
                {category?.name || thread.category}
              </Badge>
            </div>
            
            <h1 className="text-2xl font-bold mb-4">{thread.title}</h1>
            
            <div className="flex items-center space-x-4 mb-4 text-sm text-muted-foreground">
              <div className="flex items-center space-x-2">
                <div className={`w-8 h-8 bg-gradient-to-r ${threadAvatarGradient} rounded-full flex items-center justify-center`}>
                  <KeyRound className="text-white h-4 w-4" />
                </div>
                <span className="font-medium">{thread.authorName || 'Anonymous'}</span>
              </div>
              <span>{formatRelativeTime(new Date(thread.createdAt))}</span>
              <span className="flex items-center space-x-1">
                <MessageSquare className="h-3 w-3" />
                <span>{thread.replyCount} replies</span>
              </span>
              <span className="flex items-center space-x-1">
                <Eye className="h-3 w-3" />
                <span>{thread.viewCount} views</span>
              </span>
            </div>
            
            <div className="prose prose-gray dark:prose-invert max-w-none mb-4">
              <p className="whitespace-pre-wrap">{thread.content}</p>
            </div>
            
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm" className="text-gray-400 hover:text-red-500">
                <Flag className="h-4 w-4 mr-1" />
                Report
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Reply Form */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <h3 className="font-medium mb-3">Post a Reply</h3>
            <Textarea
              rows={4}
              placeholder="Share your thoughts..."
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              className="mb-3 resize-none"
            />
            <div className="flex justify-end">
              <Button 
                onClick={handlePostReply}
                disabled={createReplyMutation.isPending}
              >
                {createReplyMutation.isPending ? "Posting..." : "Post Reply"}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Replies */}
        <Card>
          <CardContent className="p-6">
            <h3 className="font-medium mb-4">
              Replies ({replies.length})
            </h3>
            
            {repliesLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse border-l-4 border-gray-200 dark:border-slate-600 pl-4">
                    <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-1/4 mb-2"></div>
                    <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-full mb-1"></div>
                    <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-2/3"></div>
                  </div>
                ))}
              </div>
            ) : replies.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No replies yet. Be the first to respond!
              </div>
            ) : (
              <div className="space-y-4">
                {replies.map((reply, index) => {
                  const replyAvatarGradient = getAvatarGradient(reply.authorId);
                  
                  return (
                    <div key={reply.id}>
                      <div className="border-l-4 border-gray-200 dark:border-slate-600 pl-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <div className={`w-6 h-6 bg-gradient-to-r ${replyAvatarGradient} rounded-full flex items-center justify-center`}>
                                <KeyRound className="text-white h-3 w-3" />
                              </div>
                              <span className="font-medium">{reply.authorName || 'Anonymous'}</span>
                              <span className="text-sm text-muted-foreground">
                                {formatRelativeTime(new Date(reply.createdAt))}
                              </span>
                            </div>
                            <p className="ml-9 whitespace-pre-wrap text-gray-700 dark:text-slate-300">
                              {reply.content}
                            </p>
                          </div>
                          
                          <div className="flex items-center space-x-2 ml-4">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-gray-400 hover:text-red-500"
                              title="Report"
                            >
                              <Flag className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-gray-400 hover:text-red-500"
                              title="Delete"
                              onClick={() => handleDeleteReply(reply.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                      
                      {index < replies.length - 1 && (
                        <Separator className="my-4" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      

    </div>
  );
}
