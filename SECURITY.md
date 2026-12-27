# Security

Report suspected vulnerabilities privately through GitHub's private vulnerability reporting
feature if enabled. If unavailable, open an issue asking maintainers for a private reporting
channel; do not include exploit details or credentials in a public issue.

Only the latest release is intended to receive fixes. The static site has no authentication;
the MCP server runs with its client's local permissions and is not designed as a public network
service. Maintainers should review dependency, code-scanning, and secret-scanning alerts and rotate
any exposed credentials.
