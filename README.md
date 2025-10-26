# 🔐 KAT-Coder Proxy Server

A secure compatibility layer between OpenAI-compatible clients (like Zed editor, VS Code, Cursor) and the Streamlake KAT-Coder API, which requires custom parameters and returns Server-Sent Events (SSE) responses.

## 🎯 Problem Solved

The Streamlake KAT-Coder API requires:
- An `"Action": "ChatCompletion"` parameter in request bodies
- Server-Sent Events (SSE) response format handling
- Proper authentication headers

Most OpenAI-compatible clients don't support these custom requirements. This proxy acts as a secure translation layer that adds the required functionality while protecting your API credentials.

## ✨ Security Features

- 🔐 **No Hardcoded Secrets** - API keys only read from environment variables
- 🛡️ **Input Validation** - Request size limits and parameter validation
- 🚫 **Secure Defaults** - Safe CORS headers and timeouts
- 📝 **Secure Logging** - API keys are masked in logs
- 🔒 **Error Handling** - Detailed error messages without exposing secrets

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ installed
- Your KAT-Coder API key (from your KAT-Coder dashboard)
- Basic command line knowledge

### Installation

```bash
# Clone or download the proxy files
git clone https://github.com/your-username/kat-coder-proxy.git
cd kat-coder-proxy

# Install dependencies
npm install

# Run the interactive setup wizard
npm run setup
```

### Basic Usage

```bash
# Install dependencies (first run only)
npm install

# Start the proxy using Node.js (builds TypeScript automatically)
npm start

# Or run directly with Bun
bun run proxy.ts
```

### Configuration

Create a `.env` file (required):

```bash
# Copy the template
cp .env.example .env

# Edit .env with your configuration
KAT_API_KEY=your-actual-kat-coder-api-key-here
PORT=3530
LOG_LEVEL=info
```

**🔑 API Key Required:** You MUST provide your own KAT-Coder API key in the `.env` file. The proxy will not start without it.

## ⚙️ Configuration

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `KAT_API_KEY` | **Yes** | - | Your KAT-Coder API authentication key |
| `KAT_API_URL` | No | `https://vanchin.streamlake.ai/api/gateway/v1/endpoints/chat/completions` | KAT-Coder API endpoint |
| `PORT` | No | `3530` | Proxy server port |
| `LOG_LEVEL` | No | `info` | Logging level: `debug`, `info`, `warn`, `error` |

### Managing Configuration

- Edit `.env` to change defaults such as `PORT` or `LOG_LEVEL`
- Restart the proxy after saving `.env`
- For one-off overrides, set environment variables in your shell before `npm start` or `bun run proxy.ts`

## 🖥️ Client Configuration

### Zed Editor

Add this to your Zed `settings.json`:

```json
{
  "language_models": {
    "openai_compatible": {
      "Streamlake": {
        "api_url": "http://localhost:3530/v1",
        "available_models": [
          {
            "name": "ep-fgfnpl-1761472806344654993",
            "display_name": "KAT-Coder-Air-V1",
            "max_tokens": 128000,
            "max_output_tokens": 8192,
            "capabilities": {
              "tools": true,
              "images": false,
              "parallel_tool_calls": false
            }
          },
          {
            "name": "ep-3zq6qu-1761472456325579448",
            "display_name": "KAT-Coder-Pro-V1",
            "max_tokens": 128000,
            "max_output_tokens": 8192,
            "capabilities": {
              "tools": true,
              "images": false,
              "parallel_tool_calls": false
            }
          }
        ]
      }
    }
  }
}
```

### VS Code

```json
{
  "ai.chat.models": [
    {
      "provider": "OpenAI",
      "model": "ep-fgfnpl-1761472806344654993",
      "endpoint": "http://localhost:3530/v1",
      "name": "KAT-Coder-Air-V1"
    }
  ]
}
```

### Cursor

```json
{
  "models": [
    {
      "provider": "openai-compatible",
      "apiBase": "http://localhost:3530/v1",
      "model": "ep-fgfnpl-1761472806344654993",
      "title": "KAT-Coder-Air-V1"
    }
  ]
}
```

## 🔍 Monitoring & Debugging

### Health Check

```bash
# Check proxy status
curl http://localhost:3530/health
```

Response:
```json
{
  "status": "ok",
  "uptime": 3600,
  "version": "1.0.0",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "config": {
    "port": 3530,
    "katApiUrl": "https://***@***",
    "logLevel": "info",
    "apiKeyConfigured": true
  },
  "stats": {
    "requests": 150,
    "errors": 2,
    "totalTokens": 45000
  }
}
```

### Debug Mode

Enable detailed logging for troubleshooting:

```bash
# Update LOG_LEVEL=debug in your .env file (or export/set it once)
npm start

# Or run with Bun
bun run proxy.ts
```

Debug mode shows:
- Incoming request details
- API transformations
- Response handling
- Error stack traces

## 🛠️ API Endpoints

### Main Chat Endpoint

- **URL**: `/v1/chat/completions`
- **Method**: `POST`
- **Format**: OpenAI-compatible
- **Features**: Streaming and non-streaming support

### Health Check Endpoint

- **URL**: `/health` or `/status`
- **Method**: `GET`
- **Returns**: Server status and usage statistics

## 🧪 Testing

### Basic Test

```bash
curl -X POST http://localhost:3530/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{
    "model": "ep-fgfnpl-1761472806344654993",
    "messages": [{"role": "user", "content": "Hello, test message"}]
  }'
```

### Streaming Test

```bash
curl -X POST http://localhost:3530/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{
    "model": "ep-fgfnpl-1761472806344654993",
    "messages": [{"role": "user", "content": "Hello"}],
    "stream": true
  }'
```

## 🐛 Troubleshooting

### Common Issues

#### "KAT_API_KEY environment variable is required"

**Cause**: No API key provided in environment
**Solution**: Create `.env` file with your KAT-Coder API key

#### "Connection Refused"

**Cause**: Proxy server not running
**Solution**: Start with `npm start` or `node proxy.js`

#### "Invalid API Key"

**Cause**: Incorrect or expired API key
**Solution**: Update KAT_API_KEY in your `.env` file

#### Request Timeout

**Cause**: Network issues or API rate limits
**Solution**: Check connection and API usage limits

### Security Best Practices

- ✅ **Never commit `.env` file to version control**
- ✅ **Use environment-specific API keys**
- ✅ **Rotate API keys regularly**
- ✅ **Monitor usage and logs**
- ❌ **Never share your API key publicly**
- ❌ **Don't hardcode credentials in code**

## 📁 Project Structure

```
kat-coder-proxy/
├── proxy.js              # Main proxy server (secure)
├── install.js            # Interactive setup wizard
├── package.json          # Project metadata
├── README.md             # This documentation
├── CONTRIBUTING.md        # Contribution guidelines
├── LICENSE               # MIT license
├── .gitignore           # Git ignore rules
└── .env.example         # Environment variable template
```

## 🚀 Production Deployment

### Running as a Service

#### Windows Service

```bash
npm install -g node-windows
# Create service using provided scripts
```

#### Linux Systemd

```bash
# Create systemd service file
sudo nano /etc/systemd/system/kat-coder-proxy.service

# Enable and start
sudo systemctl enable kat-coder-proxy
sudo systemctl start kat-coder-proxy
```

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY proxy.js .
EXPOSE 3530
USER node
CMD ["node", "proxy.js"]
```

```bash
docker build -t kat-coder-proxy .
docker run -d -p 3530:3530 --env-file .env kat-coder-proxy
```

## 🔒 Security Considerations

### Input Validation

- Request size limited to 10MB
- Model name format validation
- JSON parsing with error handling

### Network Security

- Configurable timeouts
- CORS headers for web clients
- No exposed sensitive information in error messages

### Logging Security

- API keys masked in logs
- Configurable log levels
- No sensitive data in debug output

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## 🔗 Links

- [KAT-Coder Documentation](https://docs.streamlake.ai/)
- [Zed Editor](https://zed.dev/)
- [VS Code](https://code.visualstudio.com/)
- [Cursor Editor](https://cursor.sh/)

## 📞 Support

- **Security Issues**: Use GitHub's private reporting
- **Bug Reports**: Open an issue with detailed information
- **Feature Requests**: Use GitHub Discussions
- **API Issues**: Contact KAT-Coder support directly

---

**⚠️ Security Notice**: This proxy requires your personal KAT-Coder API key. Never share your `.env` file or commit it to version control. The proxy is designed to securely handle your API credentials when configured properly.