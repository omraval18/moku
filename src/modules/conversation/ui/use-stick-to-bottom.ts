import { useLayoutEffect, useRef, useState } from "react";

const SLACK = 48;

/** Follows growing content until the reader scrolls away from the end. */
export function useStickToBottom() {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const stuckRef = useRef(true);
  const [isStuck, setIsStuck] = useState(true);

  const stick = (next: boolean) => {
    stuckRef.current = next;
    setIsStuck(next);
  };

  const scrollToEnd = () => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    stick(true);
    scroller.scrollTop = scroller.scrollHeight;
  };

  useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;
    const follow = () => {
      if (stuckRef.current) scroller.scrollTop = scroller.scrollHeight;
    };
    follow();
    const observer = new ResizeObserver(follow);
    observer.observe(content);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  const onScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const { scrollHeight, scrollTop, clientHeight } = scroller;
    stick(scrollHeight - scrollTop - clientHeight < SLACK);
  };

  return { scrollerRef, contentRef, onScroll, isStuck, scrollToEnd };
}
