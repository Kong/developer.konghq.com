import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

export function useDropdown({ disabled, itemFocus = true } = {}) {
  const isOpen = ref(false);
  const containerRef = ref(null);
  const triggerRef = ref(null);

  const isDisabled = () => (typeof disabled === 'function' ? disabled() : disabled?.value ?? false);

  function items() {
    if (!containerRef.value) return [];
    return [
      ...containerRef.value.querySelectorAll(
        '[role="menuitem"], [role="menuitemradio"], [role="option"], [role="radio"]'
      ),
    ];
  }

  function focusItem(index) {
    items()[index]?.focus();
  }

  function open(focusIndex = 0) {
    if (isDisabled()) return;
    isOpen.value = true;
    if (!itemFocus) return;
    return nextTick(() => focusItem(focusIndex));
  }

  function openLast() {
    open(items().length - 1);
  }

  function close() {
    isOpen.value = false;
  }

  function toggle() {
    isOpen.value ? close() : open();
  }

  function handleTriggerKeydown(e) {
    switch (e.key) {
      case 'Enter':
      case ' ':
      case 'ArrowDown':
        e.preventDefault();
        open();
        break;
      case 'ArrowUp':
        e.preventDefault();
        openLast();
        break;
    }
  }

  function handleItemKeydown(e, index) {
    const list = items();
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        focusItem((index + 1) % list.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        focusItem(index === 0 ? list.length - 1 : index - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        list[index]?.click();
        break;
      case 'Tab':
        if (itemFocus) close();
        break;
    }
  }

  function handleClickOutside(e) {
    if (containerRef.value && !containerRef.value.contains(e.target)) {
      close();
    }
  }

  function handleDocumentKeydown(e) {
    if (e.key === 'Escape' && isOpen.value) {
      close();
      triggerRef.value?.focus();
    }
  }

  onMounted(() => {
    document.addEventListener('click', handleClickOutside, true);
    document.addEventListener('keydown', handleDocumentKeydown);
  });

  watch(isDisabled, (nowDisabled) => {
    if (!nowDisabled) return;
    const hadFocus = containerRef.value?.contains(document.activeElement);
    close();
    if (hadFocus) triggerRef.value?.focus();
  });

  onBeforeUnmount(() => {
    document.removeEventListener('click', handleClickOutside, true);
    document.removeEventListener('keydown', handleDocumentKeydown);
  });

  return {
    isOpen,
    containerRef,
    triggerRef,
    open,
    close,
    toggle,
    handleTriggerKeydown,
    handleItemKeydown,
  };
}
