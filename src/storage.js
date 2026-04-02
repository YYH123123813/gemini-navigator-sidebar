/**
 * storage.js
 * Handles saving and loading folder hierarchy for Gemini sidebars.
 * Relies on chrome.storage.local.
 *
 * Folder Data Structure:
 * {
 *   "folderId123": {
 *     id: "folderId123",
 *     name: "Work Prompts",
 *     color: "#4285f4",
 *     chats: ["chatId1", "chatId2"] // Store the Gemini chat UUIDs or URL paths here
 *   }
 * }
 */

export const Storage = {

    /**
     * Get all folders mapping from chrome storage.
     * @returns {Promise<Object>} The folders object.
     */
    async getFolders() {
        return new Promise((resolve) => {
            chrome.storage.local.get(['geminiFolders'], (result) => {
                resolve(result.geminiFolders || {});
            });
        });
    },

    /**
     * Save the entire folder object to storage.
     * @param {Object} folders - The folders mapping to save.
     */
    async saveFolders(folders) {
        return new Promise((resolve) => {
            chrome.storage.local.set({ geminiFolders: folders }, () => {
                resolve();
            });
        });
    },

    /**
     * Create a new empty folder.
     * @param {string} name - Name of the folder.
     * @param {string} color - Hex color for the folder.
     * @returns {Promise<string>} The ID of the newly created folder.
     */
    async createFolder(name, color = '#666666') {
        const folders = await this.getFolders();
        const id = 'folder_' + Date.now().toString(36) + Math.random().toString(36).substring(2);

        folders[id] = {
            id,
            name,
            color,
            chats: [],
            createdAt: Date.now()
        };

        await this.saveFolders(folders);
        return id;
    },

    /**
     * Delete a folder by ID. Note: This does not delete the chats inside Gemini,
     * it just removes them from our organizational structure.
     * @param {string} folderId 
     */
    async deleteFolder(folderId) {
        const folders = await this.getFolders();
        if (folders[folderId]) {
            delete folders[folderId];
            await this.saveFolders(folders);
        }
    },

    /**
     * Move a chat into a specific folder.
     * Removes the chat from any other folder it might be in first.
     * @param {string} chatId - The Gemini chat ID/URL path segment.
     * @param {string} folderId - The ID of the destination folder.
     */
    async moveChatToFolder(chatId, folderId) {
        const folders = await this.getFolders();

        // 1. Remove from any existing folder
        for (const id in folders) {
            folders[id].chats = folders[id].chats.filter(c => c !== chatId);
        }

        // 2. Add to new folder
        if (folders[folderId]) {
            // Avoid duplicates
            if (!folders[folderId].chats.includes(chatId)) {
                folders[folderId].chats.push(chatId);
            }
        }

        await this.saveFolders(folders);
    },

    /**
     * Remove a chat from all folders (put it back in the unorganized root).
     * @param {string} chatId 
     */
    async removeChatFromFolder(chatId) {
        const folders = await this.getFolders();
        let changed = false;

        for (const id in folders) {
            const initialLength = folders[id].chats.length;
            folders[id].chats = folders[id].chats.filter(c => c !== chatId);
            if (folders[id].chats.length !== initialLength) {
                changed = true;
            }
        }

        if (changed) {
            await this.saveFolders(folders);
        }
    },

    /**
     * Update folder metadata.
     */
    async updateFolder(folderId, updates) {
        const folders = await this.getFolders();
        if (folders[folderId]) {
            folders[folderId] = { ...folders[folderId], ...updates };
            await this.saveFolders(folders);
        }
    }
};
