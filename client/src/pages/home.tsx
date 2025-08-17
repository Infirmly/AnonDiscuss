import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { Thread } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useTheme } from "@/components/theme-provider";
import { generateAnonymousId, getAvatarGradient, formatRelativeTime } from "@/lib/anonymous";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { 
  MessageSquare, 
  Eye, 
  Flag, 
  Trash2, 
  Plus, 
  Search, 
  Moon, 
  Sun,
  KeyRound
} from "lucide-react";

const categories = [
  { id: 'all', name: 'All Discussions', color: 'bg-primary/10 text-primary' },
  { id: 'general', name: 'General', color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200' },
  { id: 'technology', name: 'Technology', color: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200' },
  { id: 'lifestyle', name: 'Lifestyle', color: 'bg-pink-100 dark:bg-pink-900/30 text-pink-800 dark:text-pink-200' },
  { id: 'questions', name: 'Questions', color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200' },
  { id: 'random', name: 'Random', color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-200' },
];

export default function Home() {
  const { theme, setTheme } = useTheme();

  const { toast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('latest');
  const [showNewThreadDialog, setShowNewThreadDialog] = useState(false);

  const [newThread, setNewThread] = useState({
    title: '',
    content: '',
    category: 'general',
  });

  // Fetch threads
  const { data: threads = [], isLoading } = useQuery({
    queryKey: ['/api/threads', selectedCategory, searchQuery, sortBy],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (searchQuery) params.append('search', searchQuery);
      if (sortBy) params.append('sortBy', sortBy);
      
      const response = await fetch(`/api/threads?${params}`);
      if (!response.ok) throw new Error('Failed to fetch threads');
      return response.json() as Promise<Thread[]>;
    },
  });

  // Fetch category counts
  const { data: categoryCounts = {} } = useQuery({
    queryKey: ['/api/categories/counts'],
    queryFn: async () => {
      const response = await fetch('/api/categories/counts');
      if (!response.ok) throw new Error('Failed to fetch category counts');
      return response.json() as Promise<Record<string, number>>;
    },
  });

  // Create thread mutation
  const createThreadMutation = useMutation({
    mutationFn: async (threadData: typeof newThread) => {
      const threadWithAuthor = {
        ...threadData,
        authorId: generateAnonymousId(),
      };
      const response = await apiRequest('POST', '/api/threads', threadWithAuthor);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/threads'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories/counts'] });
      setShowNewThreadDialog(false);
      setNewThread({ title: '', content: '', category: 'general' });
      toast({ title: "Thread created successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to create thread", variant: "destructive" });
    },
  });

  // Delete thread mutation
  const deleteThreadMutation = useMutation({
    mutationFn: async (threadId: string) => {
      await apiRequest('DELETE', `/api/threads/${threadId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/threads'] });
      queryClient.invalidateQueries({ queryKey: ['/api/categories/counts'] });
      toast({ title: "Thread deleted successfully!" });
    },
    onError: () => {
      toast({ title: "Failed to delete thread", variant: "destructive" });
    },
  });

  const handleCreateThread = () => {
    if (!newThread.title.trim() || !newThread.content.trim()) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }
    createThreadMutation.mutate(newThread);
  };

  const handleNewThreadClick = () => {
    setShowNewThreadDialog(true);
  };

  const handleDeleteThread = (threadId: string) => {
    if (confirm('Are you sure you want to delete this thread?')) {
      deleteThreadMutation.mutate(threadId);
    }
  };

  const getTotalThreads = () => {
    return Object.values(categoryCounts).reduce((total, count) => total + count, 0);
  };

  const getCategoryCount = (categoryId: string) => {
    if (categoryId === 'all') return getTotalThreads();
    return categoryCounts[categoryId] || 0;
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      {/* Header */}
      <header className="bg-white dark:bg-slate-800 shadow-sm border-b border-gray-200 dark:border-slate-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo and Brand */}
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <MessageSquare className="text-white h-4 w-4" />
                </div>
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">AnonForum</h1>
              </div>
            </div>

            {/* Search Bar */}
            <div className="flex-1 max-w-lg mx-8">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Search threads and posts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2"
                />
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              >
                {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              </Button>
              

              
              <Dialog open={showNewThreadDialog} onOpenChange={setShowNewThreadDialog}>
                <DialogTrigger asChild>
                  <Button 
                    className="bg-primary hover:bg-primary/90"
                    onClick={handleNewThreadClick}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    New Thread
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[600px]">
                  <DialogHeader>
                    <DialogTitle>Create New Thread</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Category</label>
                      <Select
                        value={newThread.category}
                        onValueChange={(value) => setNewThread({ ...newThread, category: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.slice(1).map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Thread Title</label>
                      <Input
                        placeholder="What's your thread about?"
                        value={newThread.title}
                        onChange={(e) => setNewThread({ ...newThread, title: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Content</label>
                      <Textarea
                        rows={6}
                        placeholder="Share your thoughts..."
                        value={newThread.content}
                        onChange={(e) => setNewThread({ ...newThread, content: e.target.value })}
                        className="resize-none"
                      />
                    </div>
                    <div className="flex justify-end space-x-3">
                      <Button variant="ghost" onClick={() => setShowNewThreadDialog(false)}>
                        Cancel
                      </Button>
                      <Button 
                        onClick={handleCreateThread}
                        disabled={createThreadMutation.isPending}
                      >
                        {createThreadMutation.isPending ? "Posting..." : "Post Thread"}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          <aside className="lg:w-64 flex-shrink-0">
            <Card>
              <CardContent className="p-6">
                <h2 className="text-lg font-semibold mb-4">Categories</h2>
                <nav className="space-y-2">
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => setSelectedCategory(category.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-lg transition-colors text-left ${
                        selectedCategory === category.id
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'hover:bg-gray-50 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-300'
                      }`}
                    >
                      <span>{category.name}</span>
                      <Badge variant="secondary" className="text-xs">
                        {getCategoryCount(category.id)}
                      </Badge>
                    </button>
                  ))}
                </nav>

                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-slate-700">
                  <h3 className="text-sm font-medium mb-3">Sort by</h3>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="latest">Latest Activity</SelectItem>
                      <SelectItem value="most-replies">Most Replies</SelectItem>
                      <SelectItem value="newest">Newest First</SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </aside>

          {/* Main Content */}
          <main className="flex-1">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Card key={i} className="animate-pulse">
                    <CardContent className="p-6">
                      <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-3/4 mb-2"></div>
                      <div className="h-4 bg-gray-200 dark:bg-slate-700 rounded w-1/2 mb-4"></div>
                      <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-full mb-1"></div>
                      <div className="h-3 bg-gray-200 dark:bg-slate-700 rounded w-2/3"></div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : threads.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <h3 className="text-lg font-semibold mb-2">No threads found</h3>
                  <p className="text-muted-foreground mb-4">
                    {searchQuery 
                      ? "Try adjusting your search terms or create a new thread."
                      : "Be the first to start a discussion in this category!"
                    }
                  </p>
                  <Button onClick={() => setShowNewThreadDialog(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create First Thread
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {threads.map((thread) => {
                  const category = categories.find(c => c.id === thread.category);
                  const avatarGradient = getAvatarGradient(thread.authorId);
                  
                  return (
                    <Card key={thread.id} className="hover:shadow-md transition-shadow">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-3">
                              <Badge className={category?.color}>
                                {category?.name || thread.category}
                              </Badge>
                            </div>
                            
                            <Link href={`/thread/${thread.id}`}>
                              <h3 className="text-xl font-semibold mb-2 hover:text-primary cursor-pointer">
                                {thread.title}
                              </h3>
                            </Link>
                            
                            <p className="text-muted-foreground mb-4 line-clamp-2">
                              {thread.content}
                            </p>
                            
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                                <div className="flex items-center space-x-2">
                                  <div className={`w-6 h-6 bg-gradient-to-r ${avatarGradient} rounded-full flex items-center justify-center`}>
                                    <KeyRound className="text-white h-3 w-3" />
                                  </div>
                                  <span>{thread.authorName || 'Anonymous'}</span>
                                </div>
                                <span>{formatRelativeTime(new Date(thread.createdAt))}</span>
                                <span className="flex items-center space-x-1">
                                  <MessageSquare className="h-3 w-3" />
                                  <span>{thread.replyCount}</span>
                                </span>
                                <span className="flex items-center space-x-1">
                                  <Eye className="h-3 w-3" />
                                  <span>{thread.viewCount}</span>
                                </span>
                              </div>
                              
                              <div className="flex items-center space-x-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-gray-400 hover:text-red-500"
                                  title="Report"
                                >
                                  <Flag className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-gray-400 hover:text-red-500"
                                  title="Delete"
                                  onClick={() => handleDeleteThread(thread.id)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Pagination placeholder - would implement if needed */}
            {threads.length > 0 && (
              <div className="flex justify-center mt-8">
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm" disabled>
                    Previous
                  </Button>
                  <Button variant="default" size="sm">
                    1
                  </Button>
                  <Button variant="outline" size="sm" disabled>
                    Next
                  </Button>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
      

    </div>
  );
}
