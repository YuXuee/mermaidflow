// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import * as path from 'path';

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
	console.log('Congratulations, your extension "mermaidflow" is now active!');

	// Create and show a new WebView panel when the command is executed
	let currentPanel: vscode.WebviewPanel | undefined = undefined;

	const disposable = vscode.commands.registerCommand('mermaidflow.openEditor', () => {
		const activeEditor = vscode.window.activeTextEditor;
		if (!activeEditor) {
			vscode.window.showErrorMessage('No active editor found.');
			return;
		}

		// Create or show the WebView panel
		if (currentPanel) {
			currentPanel.reveal(vscode.ViewColumn.Beside);
		} else {
			currentPanel = vscode.window.createWebviewPanel(
				'mermaidEditor',
				'Mermaid Editor',
				vscode.ViewColumn.Beside,
				{
					enableScripts: true,
					localResourceRoots: [vscode.Uri.file(path.join(context.extensionPath, 'media'))]
				}
			);

			// Get the current document content
			const currentContent = activeEditor.document.getText();

			// Set WebView HTML content
			currentPanel.webview.html = getWebviewContent(currentPanel.webview, context.extensionPath, currentContent);

			// Handle message from WebView
			currentPanel.webview.onDidReceiveMessage(
				(message: any) => {
					switch (message.command) {
						case 'updateContent':
							// Update the editor content with the modified Mermaid code
							const edit = new vscode.WorkspaceEdit();
							const document = activeEditor.document;
							edit.replace(
								document.uri,
								new vscode.Range(
									0,
									0,
									document.lineCount - 1,
									document.lineAt(document.lineCount - 1).text.length
								),
								message.content
							);
							vscode.workspace.applyEdit(edit);
							return;
					}
				},
				undefined,
				context.subscriptions
			);

			// Update WebView when the document changes
			const disposableDocChange = vscode.workspace.onDidChangeTextDocument(
				event => {
					if (event.document === activeEditor.document && currentPanel) {
						currentPanel.webview.postMessage({
							command: 'updateDiagram',
							content: event.document.getText()
						});
					}
				}
			);

			// Clean up when the panel is closed
			currentPanel.onDidDispose(
				() => {
					disposableDocChange.dispose();
					currentPanel = undefined;
				},
				undefined,
				context.subscriptions
			);
		}
	});

	context.subscriptions.push(disposable);
}

// Get HTML content for the WebView
function getWebviewContent(webview: vscode.Webview, extensionPath: string, initialContent: string): string {
	// Get local resource URIs for scripts and styles
	const mermaidUri = webview.asWebviewUri(vscode.Uri.file(
		path.join(extensionPath, 'node_modules', 'mermaid', 'dist', 'mermaid.min.js')
	));

	return `
		<!DOCTYPE html>
		<html lang="en">
		<head>
			<meta charset="UTF-8">
			<meta name="viewport" content="width=device-width, initial-scale=1.0">
			<title>Mermaid Editor</title>
			<style>
				/* VS Code Theme Variables */
				:root {
					--vscode-editor-background: #ffffff;
					--vscode-editor-foreground: #000000;
					--vscode-editor-lineHighlightBackground: #f0f0f0;
					--vscode-editor-border: #e0e0e0;
					--vscode-sideBar-background: #f5f5f5;
					--vscode-titleBar-activeBackground: #f5f5f5;
					--vscode-titleBar-activeForeground: #000000;
					--vscode-font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
					--vscode-font-size: 14px;
					--vscode-editor-font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
				}
				
				/* Dark Theme Support */
				@media (prefers-color-scheme: dark) {
					:root {
						--vscode-editor-background: #1e1e1e;
						--vscode-editor-foreground: #d4d4d4;
						--vscode-editor-lineHighlightBackground: #2a2d2e;
						--vscode-editor-border: #3e3e42;
						--vscode-sideBar-background: #252526;
						--vscode-titleBar-activeBackground: #252526;
						--vscode-titleBar-activeForeground: #cccccc;
					}
				}
				
				body {
					font-family: var(--vscode-font-family);
					margin: 0;
					padding: 0;
					height: 100vh;
					display: grid;
					grid-template-columns: 1fr 1fr;
					grid-template-rows: 32px 1fr;
					overflow: hidden;
					background-color: var(--vscode-editor-background);
					color: var(--vscode-editor-foreground);
				}
				
				.editor-container,
				.preview-container {
					display: flex;
					flex-direction: column;
					height: 100%;
					grid-row: 1 / -1;
				}
				
				.editor-container {
					border-right: 1px solid var(--vscode-editor-border);
					grid-column: 1;
				}
				
				.preview-container {
					grid-column: 2;
				}
				
				.editor-header,
				.preview-header {
					padding: 6px 16px;
					background: var(--vscode-titleBar-activeBackground);
					color: var(--vscode-titleBar-activeForeground);
					border-bottom: 1px solid var(--vscode-editor-border);
					font-weight: 500;
					font-size: 12px;
					line-height: 20px;
					user-select: none;
					display: flex;
					align-items: center;
					justify-content: space-between;
				}
				
				#editor {
					flex: 1;
					padding: 16px;
					font-family: var(--vscode-editor-font-family);
					font-size: var(--vscode-font-size);
					line-height: 1.6;
					border: none;
					outline: none;
					overflow: auto;
					resize: none;
					background-color: var(--vscode-editor-background);
					color: var(--vscode-editor-foreground);
					white-space: pre;
					tab-size: 2;
					transition: background-color 0.2s ease;
				}
				
				#editor:focus {
					box-shadow: none;
				}
				
				#editor::-webkit-scrollbar {
					width: 10px;
					height: 10px;
				}
				
				#editor::-webkit-scrollbar-track {
					background: transparent;
				}
				
				#editor::-webkit-scrollbar-thumb {
					background: var(--vscode-editor-border);
					border-radius: 5px;
				}
				
				#editor::-webkit-scrollbar-thumb:hover {
					background: #a0a0a0;
				}
				
				#preview {
					flex: 1;
					padding: 20px;
					overflow: auto;
					background-color: var(--vscode-sideBar-background);
					transition: background-color 0.2s ease;
				}
				
				#preview::-webkit-scrollbar {
					width: 10px;
					height: 10px;
				}
				
				#preview::-webkit-scrollbar-track {
					background: transparent;
				}
				
				#preview::-webkit-scrollbar-thumb {
					background: var(--vscode-editor-border);
					border-radius: 5px;
				}
				
				#preview::-webkit-scrollbar-thumb:hover {
					background: #a0a0a0;
				}
				
				.mermaid {
					max-width: 100%;
					height: auto;
					padding: 20px;
					background: var(--vscode-editor-background);
					border-radius: 4px;
					box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
					transition: all 0.2s ease;
				}
				
				/* Animation for diagram updates */
				@keyframes fadeIn {
					from { opacity: 0; transform: translateY(10px); }
					to { opacity: 1; transform: translateY(0); }
				}
				
				.mermaid {
					animation: fadeIn 0.3s ease-out;
				}
			</style>
		</head>
		<body>
			<div class="editor-container">
				<div class="editor-header">Mermaid Code</div>
				<textarea id="editor">${initialContent}</textarea>
			</div>
			<div class="preview-container">
				<div class="preview-header">Preview</div>
				<div id="preview"><div class="mermaid">${initialContent}</div></div>
			</div>

			<!-- Use CDN for Mermaid to ensure compatibility -->
			<script src="https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js"></script>
			<script>
				// Get DOM elements
				const editor = document.getElementById('editor');
				const preview = document.getElementById('preview');
				
				// Initialize Mermaid with proper configuration
				mermaid.initialize({
					startOnLoad: false,
					theme: 'base',
					securityLevel: 'loose',
					logLevel: 'error'
				});
				
				// Update preview with new content
				function updatePreview(content) {
					// Clear previous content
					preview.innerHTML = '';
					
					// Create a new mermaid container
					const mermaidContainer = document.createElement('div');
					mermaidContainer.className = 'mermaid';
					mermaidContainer.textContent = content;
					preview.appendChild(mermaidContainer);
					
					// Render the diagram
					try {
						mermaid.run();
					} catch (e) {
						preview.innerHTML = '<div style="color: red; padding: 16px;">Error: Failed to render diagram</div>';
					}
				}
				
				// Update diagram when editor content changes
				let debounceTimer;
				editor.addEventListener('input', function() {
					clearTimeout(debounceTimer);
					debounceTimer = setTimeout(function() {
						// Update the VS Code editor content
						vscode.postMessage({
							command: 'updateContent',
							content: editor.value
						});
						
						// Update the preview
						updatePreview(editor.value);
					}, 300);
				});
				
				// Listen for messages from VS Code extension
				window.addEventListener('message', function(event) {
					const message = event.data;
					if (message.command === 'updateDiagram' && editor.value !== message.content) {
						editor.value = message.content;
						updatePreview(message.content);
					}
				});
				
				// Initial render
				updatePreview(editor.value);
			</script>
		</body>
		</html>
	`;
}

// This method is called when your extension is deactivated
export function deactivate() {}
