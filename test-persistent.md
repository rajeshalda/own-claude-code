# Testing Persistent Session

## What was fixed:

1. **Issue**: The `startDefaultMode()` function was not being awaited, causing the process to exit immediately after starting
2. **Fix**: Wrapped the main logic in an async `main()` function that properly awaits the chat session

## Expected Behavior:

```bash
npm start
```

Should:
1. Show welcome banner
2. Show prompt: `> `
3. Wait for user input
4. After response, show status line and return to prompt
5. Stay open indefinitely until Ctrl+C

## Test Commands:

Try these in sequence:
```
> hi
> list files in current directory
> what is 2+2
> create a test.txt file with hello world
```

All should keep the session open!

## Exit:
- Press Ctrl+C to exit gracefully
