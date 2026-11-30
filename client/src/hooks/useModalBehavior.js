import { useEffect, useRef } from 'react';

// Every open modal registers here, so Escape only closes the TOP one
const stack = [];

// Call inside any modal: Escape closes it, and the page behind stops scrolling
export default function useModalBehavior(onClose) {
    const closeRef = useRef(onClose);
    useEffect(() => {
        closeRef.current = onClose;
    });

    useEffect(() => {
        const token = {};
        stack.push(token);
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (e) => {
            if (e.key === 'Escape' && stack[stack.length - 1] === token) {
                closeRef.current();
            }
        };
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            stack.splice(stack.indexOf(token), 1);
            document.body.style.overflow = previousOverflow;
        };
    }, []);
}