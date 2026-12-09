const fieldBase = 'w-full text-right py-2 md:py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 dark:focus:ring-primary-400 dark:focus:border-primary-400 transition-all duration-200'
const textFieldBase = `${fieldBase} px-3 md:px-4`
const selectFieldBase = `relative ${fieldBase} pl-10 pr-3 md:pl-10 md:pr-4`
const selectSlots = {
    root: 'w-full',
    base: selectFieldBase,
    value: 'text-right w-full',
    trailing: 'absolute inset-y-0 left-0 flex items-center pointer-events-none',
    item: 'text-right',
    label: 'text-right',
    content: 'text-right',
}

export default defineAppConfig({
    ui: {
        colors: {
            primary: 'amber',
            neutral: 'slate'
        },

        notifications: {
            position: 'top-right'
        },
        card: {
            slots: {
                root: 'flex flex-col flex-1 h-full w-full p-2 ',
                header: 'w-full ',
                body: ' w-full flex flex-col flex-1  ',
                footer: 'w-full'
            }
        },
        table: {
            slots: {
                root: "flex-1",
                td: "p-2"
            }
        },
        tabs: {
            slots: {
                root: "flex-1",
                content: "flex flex-col  flex-1"
            }
        },
        pagination: {
            slots: {
                list: 'flex-row-reverse',

            }
        },
        
        input: {
            slots: {
                root: 'w-full',
                base: textFieldBase,
            }
        },
        select: {
            slots: selectSlots
        },
        selectMenu: {
            slots: selectSlots
        },
        textarea: {
            slots: {
                root: 'w-full',
                base: textFieldBase,
            }
        },
        formField: {
            slots: {
                error: 'text-xs mt-1 text-red-500'

            }
        }

    }
})