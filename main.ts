import type { App, Editor } from "obsidian";
import { Modal, Plugin } from "obsidian";

export default class FileExplorerPlugin extends Plugin {
	async onload() {
		this.registerEvent(
			this.app.workspace.on(
				"editor-paste",
				(evt: ClipboardEvent, editor) => {
					this.handlePasteEvent(evt, editor);
				},
			),
		);
	}

	async handlePasteEvent(evt: ClipboardEvent, editor: Editor) {
		const clipboardData = evt.clipboardData;
		if (!clipboardData || !clipboardData.types.includes("text/plain")) {
			return;
		}

		const pastedText = clipboardData.getData("text/plain");

		if (/^[a-zA-Z]:\\/.test(pastedText)) {
		evt.preventDefault();
			const response = await this.showConfirmationDialog(pastedText);

			if (response) {
				this.handleFileUrlConversion(pastedText, editor);
			} else {
				editor.replaceSelection(pastedText);
			}
		}
	}

	async showConfirmationDialog(url: string): Promise<boolean> {
		return new Promise((resolve) => {
			const modal = new ConfirmModal(this.app, url, (result) => {
				resolve(result);
			});
			modal.open();
		});
	}

	handleFileUrlConversion(url: string, editor: Editor) {
		try {
			const url_as_url = new URL(url);

			const pathname = url_as_url.pathname.split(/[/\\]/).pop();

			if (!pathname) {
				throw new Error("Invalid file URL");
			}
			const fileName = decodeURI(pathname);

			const linkText = `[${fileName}](${url_as_url.href})`;
			editor.replaceSelection(linkText);
		} catch (error) {
			console.error("Error processing file URL:", error);
			editor.replaceSelection(url);
		}
	}
}

class ConfirmModal extends Modal {
	constructor(
		app: App,
		private url: string,
		private callback: (result: boolean) => void,
	) {
		super(app);
	}

	onOpen() {
		const { contentEl } = this;

		contentEl.createEl("h2", { text: "Windows File URL Detected" });

		const urlPara = contentEl.createEl("p");
		urlPara.createEl("code", { text: this.url });

		contentEl.createEl("p", {
			text: "Do you want to convert this to a Markdon link? Click on the link should open directly in file explorer or your default application.",
		});

		const buttons = contentEl.createEl("div", {
			cls: "modal-button-container",
		});

		const confirmButton = buttons.createEl("button", {
			text: "Convert",
			cls: "mod-cta",
		});
		confirmButton.onclick = () => {
			this.callback(true);
			this.close();
		};

		const cancelButton = buttons.createEl("button", { text: "Cancel" });
		cancelButton.onclick = () => {
			this.callback(false);
			this.close();
		};
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}
}
