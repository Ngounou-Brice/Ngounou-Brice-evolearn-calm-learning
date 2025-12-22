import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { 
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Search, BookOpen, User, Loader2 } from 'lucide-react';
import { useDebounce } from '@/hooks/useDebounce';

interface SearchResult {
  id: string;
  title: string;
  type: 'course' | 'teacher';
  description?: string;
  category?: string;
}

export const GlobalSearch = ({ className }: { className?: string }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const debouncedQuery = useDebounce(query, 300);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const search = async () => {
      if (!debouncedQuery || debouncedQuery.length < 2) {
        setResults([]);
        return;
      }

      setIsLoading(true);

      try {
        // Search courses
        const { data: courses } = await supabase
          .from('courses')
          .select('id, title, description, category')
          .eq('status', 'approved')
          .or(`title.ilike.%${debouncedQuery}%,description.ilike.%${debouncedQuery}%,category.ilike.%${debouncedQuery}%`)
          .limit(5);

        const courseResults: SearchResult[] = (courses || []).map(c => ({
          id: c.id,
          title: c.title,
          type: 'course' as const,
          description: c.description || undefined,
          category: c.category || undefined,
        }));

        // Search teachers by profile name
        const { data: profiles } = await supabase
          .from('profiles')
          .select('user_id, full_name')
          .ilike('full_name', `%${debouncedQuery}%`)
          .limit(3);

        // Get teacher role users
        if (profiles && profiles.length > 0) {
          const { data: teacherRoles } = await supabase
            .from('user_roles')
            .select('user_id')
            .eq('role', 'teacher')
            .in('user_id', profiles.map(p => p.user_id));

          const teacherUserIds = new Set(teacherRoles?.map(r => r.user_id) || []);
          
          const teacherResults: SearchResult[] = profiles
            .filter(p => teacherUserIds.has(p.user_id))
            .map(p => ({
              id: p.user_id,
              title: p.full_name || 'Unknown Teacher',
              type: 'teacher' as const,
            }));

          setResults([...courseResults, ...teacherResults]);
        } else {
          setResults(courseResults);
        }
      } catch (error) {
        console.error('Search error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    search();
  }, [debouncedQuery]);

  const handleSelect = (result: SearchResult) => {
    setOpen(false);
    setQuery('');
    
    if (result.type === 'course') {
      navigate(`/course/${result.id}`);
    } else if (result.type === 'teacher') {
      navigate(`/courses?teacher=${result.id}`);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={`justify-start text-muted-foreground bg-secondary border-0 ${className}`}
        >
          <Search className="w-4 h-4 mr-2" />
          <span className="hidden sm:inline">Search courses...</span>
          <kbd className="hidden md:inline-flex ml-auto pointer-events-none h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100">
            <span className="text-xs">⌘</span>K
          </kbd>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput 
            placeholder="Search courses, teachers..." 
            value={query}
            onValueChange={setQuery}
          />
          <CommandList>
            {isLoading ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            ) : results.length === 0 && query.length >= 2 ? (
              <CommandEmpty>No results found.</CommandEmpty>
            ) : (
              <>
                {results.filter(r => r.type === 'course').length > 0 && (
                  <CommandGroup heading="Courses">
                    {results.filter(r => r.type === 'course').map((result) => (
                      <CommandItem
                        key={result.id}
                        onSelect={() => handleSelect(result)}
                        className="cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 mr-2 text-primary" />
                        <div className="flex-1 min-w-0">
                          <p className="truncate font-medium">{result.title}</p>
                          {result.category && (
                            <p className="text-xs text-muted-foreground">{result.category}</p>
                          )}
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
                {results.filter(r => r.type === 'teacher').length > 0 && (
                  <CommandGroup heading="Teachers">
                    {results.filter(r => r.type === 'teacher').map((result) => (
                      <CommandItem
                        key={result.id}
                        onSelect={() => handleSelect(result)}
                        className="cursor-pointer"
                      >
                        <User className="w-4 h-4 mr-2 text-accent" />
                        <span>{result.title}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                )}
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};
