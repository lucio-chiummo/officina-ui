import { cn } from '@lib/utils/cn';
/**
 * Form — RHF + Zod aware wrapper.
 * Why: PLAN.md §6.6. Every form goes through this primitive; never call register directly in features.
 */
import { useEffect, useRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import {
  FormProvider,
  type FieldValues,
  type SubmitHandler,
  type UseFormReturn,
} from 'react-hook-form';

type FormProps<T extends FieldValues> = Omit<
  ComponentPropsWithoutRef<'form'>,
  'onSubmit' | 'children'
> & {
  form: UseFormReturn<T>;
  onSubmit: SubmitHandler<T>;
  children: ReactNode;
};

export function Form<T extends FieldValues>({
  form,
  onSubmit,
  children,
  className,
  onReset,
  ...rest
}: FormProps<T>) {
  // `form.reset()` resets the element too, so only the event after a click on the button counts.
  const isButtonReset = useRef(false);
  const isResetting = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    // On the document: the button can be outside the form, with its id in the `form` attribute.
    const page = formRef.current?.ownerDocument;
    const onClick = (event: MouseEvent) => {
      const target = event.composedPath()[0] as Partial<Element> | undefined;
      const button = target?.closest?.<HTMLButtonElement | HTMLInputElement>('button, input');
      if (button?.type !== 'reset' || button.form !== formRef.current) return;
      isButtonReset.current = true;
      setTimeout(() => {
        isButtonReset.current = false;
      });
    };
    page?.addEventListener('click', onClick, true);
    return () => page?.removeEventListener('click', onClick, true);
  }, []);
  return (
    <FormProvider {...form}>
      <form
        ref={formRef}
        noValidate
        {...rest}
        onReset={(event) => {
          // The event of the `form.reset()` below: the app knows about this reset already.
          if (isResetting.current) return;
          onReset?.(event);
          if (!isButtonReset.current || event.defaultPrevented) return;
          isButtonReset.current = false;
          // The browser only resets what is in the fields: the old values would still be sent.
          event.preventDefault();
          isResetting.current = true;
          form.reset();
          isResetting.current = false;
        }}
        onSubmit={(e) => {
          void form.handleSubmit(onSubmit)(e);
        }}
        className={cn('oui:space-y-4', className)}
      >
        {children}
      </form>
    </FormProvider>
  );
}
