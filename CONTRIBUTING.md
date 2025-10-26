# Contributing to KAT-Coder Proxy

Thank you for your interest in contributing to the KAT-Coder Proxy project! This document provides guidelines and information for contributors.

## 🎯 Project Overview

KAT-Coder Proxy is a compatibility layer that enables OpenAI-compatible clients (like Zed editor, VS Code, Cursor) to work with the Streamlake KAT-Coder API, which requires custom parameters and returns Server-Sent Events responses.

## 🤝 How to Contribute

### Reporting Issues

1. **Search Existing Issues**: Check if your issue has already been reported
2. **Use Issue Templates**: Use the appropriate issue template when creating new issues
3. **Provide Details**: Include:
   - Operating system and version
   - Node.js version
   - Proxy version
   - Client being used (Zed, VS Code, etc.)
   - Steps to reproduce
   - Expected vs actual behavior
   - Logs (with sensitive information redacted)

### Feature Requests

1. **Discuss First**: Open an issue to discuss the feature before implementing
2. **Use Case**: Clearly describe the problem you're trying to solve
3. **Breaking Changes**: Consider backward compatibility

### Pull Requests

#### Before You Start

1. **Fork the Repository**
2. **Create a Feature Branch**: `git checkout -b feature/your-feature-name`
3. **Keep it Small**: Focus on one change per PR

#### Development Setup

```bash
# Clone your fork
git clone https://github.com/your-username/kat-coder-proxy.git
cd kat-coder-proxy

# Create a feature branch
git checkout -b feature/your-feature-name

# Set up environment
cp .env.example .env
# Edit .env with your configuration

# Start development server with live TypeScript runtime
npm run dev
```

#### Making Changes

1. **Code Style**: Follow existing code style and patterns
2. **Comments**: Add comments for complex logic
3. **Error Handling**: Include proper error handling and logging
4. **Tests**: Add tests for new functionality
5. **Documentation**: Update README.md and other documentation as needed

#### PR Guidelines

1. **Title**: Use a descriptive title (e.g., "feat: Add custom header support")
2. **Description**: Explain what you changed and why
3. **Testing**: Describe how you tested your changes
4. **Screenshots**: Include screenshots for UI changes
5. **Breaking Changes**: Clearly mark any breaking changes

## 🧪 Testing

### Manual Testing

Test your changes with different scenarios:

```bash
# Health check
curl http://localhost:3530/health

# Basic request
curl -X POST http://localhost:3530/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model":"ep-fgfnpl-1761472806344654993","messages":[{"role":"user","content":"test"}]}'

# Streaming request
curl -X POST http://localhost:3530/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model":"ep-fgfnpl-1761472806344654993","messages":[{"role":"user","content":"test"}],"stream":true}'
```

### Client Testing

Test with actual clients:
- Zed Editor
- VS Code
- Cursor
- Other OpenAI-compatible tools

## 🏗️ Development Guidelines

### Code Structure

- **proxy.ts**: Main server logic (TypeScript)
- **dist/**: Compiled JavaScript output (generated)
- **install.js**: Installation and setup wizard
- **package.json**: Project metadata and scripts

### Adding New Features

1. **Configuration**: Use environment variables for new options
2. **Logging**: Add appropriate logging at different levels
3. **Error Handling**: Handle errors gracefully and provide useful messages
4. **Backward Compatibility**: Ensure existing configurations continue to work

### Performance Considerations

- **Memory Usage**: Be mindful of memory consumption with large requests
- **Request Size**: Implement reasonable size limits
- **Error Recovery**: Handle network issues and timeouts gracefully

## 📝 Documentation

### When to Update Documentation

- Adding new configuration options
- Changing API behavior
- Adding new supported clients
- Modifying setup instructions

### Documentation Files

- **README.md**: Main documentation
- **CONTRIBUTING.md**: This file
- **LICENSE**: MIT License
- **.env.example**: Environment variable template

## 🔍 Code Review Process

### What Reviewers Look For

1. **Functionality**: Does the code work as intended?
2. **Error Handling**: Are errors handled appropriately?
3. **Performance**: Is the code efficient?
4. **Security**: Are there any security concerns?
5. **Documentation**: Is the code well-documented?
6. **Testing**: Has the code been adequately tested?

### Review Checklist

- [ ] Code follows project style guidelines
- [ ] Functionality is working as expected
- [ ] Error handling is comprehensive
- [ ] Logs are helpful but not overly verbose
- [ ] Documentation is updated
- [ ] Tests are added/updated
- [ ] No sensitive information is hardcoded

## 🚀 Release Process

### Versioning

This project follows [Semantic Versioning](https://semver.org/):

- **MAJOR**: Breaking changes
- **MINOR**: New features (backward compatible)
- **PATCH**: Bug fixes (backward compatible)

### Release Steps

1. Update version in `package.json`
2. Update CHANGELOG.md
3. Create a Git tag
4. Create GitHub Release
5. Update documentation if needed

## 🏆 Recognition

Contributors are recognized in:

- **README.md**: Contributors section
- **GitHub Release Notes**: For significant contributions
- **Release Contributors**: Listed in GitHub releases

## 📞 Getting Help

### For Contributors

- **GitHub Issues**: For bugs and feature requests
- **GitHub Discussions**: For general questions and ideas
- **Maintainers**: @maintainer-username for urgent issues

### For Users

- **GitHub Issues**: For bug reports and feature requests
- **Discussions**: For usage questions and community support
- **Documentation**: Check README.md first

## 📄 Legal

### License

By contributing to this project, you agree that your contributions will be licensed under the MIT License.

### Code of Conduct

Be respectful, constructive, and inclusive. Harassment, discrimination, or other inappropriate behavior will not be tolerated.

## 🙏 Thank You

We appreciate all contributions, whether they're:

- 🐛 Bug reports
- 💡 Feature suggestions  
- 📝 Documentation improvements
- 🔧 Code contributions
- 🧪 Testing and feedback
- 📢 Spreading the word

Every contribution helps make this project better for everyone!

---

If you have any questions about contributing, don't hesitate to ask in GitHub Discussions or open an issue.