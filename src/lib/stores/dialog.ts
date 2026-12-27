import { get, writable } from 'svelte/store';
import { t } from '#lib/i18n';

export type DialogChoice = 'confirm' | 'discard' | 'cancel';

export interface ConfirmDialogOptions {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    isDanger?: boolean;
}

export interface ChoiceDialogOptions extends ConfirmDialogOptions {
    discardText: string;
}

interface DialogState extends ConfirmDialogOptions {
    isOpen: boolean;
    discardText?: string;
    resolve: (value: DialogChoice) => void;
}

function createDialogStore() {
    const store = writable<DialogState>({
        isOpen: false,
        title: '',
        message: '',
        resolve: () => {}
    });
    const { subscribe, set } = store;

    const choose = (options: ChoiceDialogOptions): Promise<DialogChoice> => {
        return new Promise((resolve) => {
            set({
                isOpen: true,
                title: options.title,
                message: options.message,
                confirmText: options.confirmText,
                discardText: options.discardText,
                cancelText: options.cancelText,
                isDanger: options.isDanger || false,
                resolve
            });
        });
    };

    const closeChoice = (result: DialogChoice) => {
        const { resolve } = get(store);
        set({
            isOpen: false,
            title: '',
            message: '',
            resolve: () => {}
        });
        resolve(result);
    };

    return {
        subscribe,
        choose,
        confirm: (options: ConfirmDialogOptions | string): Promise<boolean> => {
            return new Promise((resolve) => {
                const parsedOptions = typeof options === 'string'
                    ? { title: get(t).common.confirm, message: options }
                    : options;
                set({
                    isOpen: true,
                    title: parsedOptions.title,
                    message: parsedOptions.message,
                    confirmText: parsedOptions.confirmText,
                    cancelText: parsedOptions.cancelText,
                    isDanger: parsedOptions.isDanger || false,
                    resolve: (choice) => resolve(choice === 'confirm')
                });
            });
        },
        closeChoice,
        close: (result: boolean) => {
            closeChoice(result ? 'confirm' : 'cancel');
        }
    };
}

export const dialogStore = createDialogStore();
