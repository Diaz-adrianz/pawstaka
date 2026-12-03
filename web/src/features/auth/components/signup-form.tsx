import { Button } from '@/components/ui/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';
import { Link, useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { RiEyeLine, RiEyeOffLine } from '@remixicon/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { signUpSchema, type SignUpValues } from '../schemas/auth.schema';
import { useSignUp } from '../api/auth.mutation';

function SignUpForm() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);

  const signUpApi = useSignUp({
    onSuccess() {
      navigate('/auth/signin', { replace: true });
    },
  });

  const form = useForm<SignUpValues>({
    resolver: yupResolver(signUpSchema),
    mode: 'onChange',
    defaultValues: {
      username: '',
      email: '',
      password: '',
      matchPassword: '',
    },
  });

  const signUp = (values: SignUpValues) => {
    toast.promise(signUpApi.mutateAsync(values), {
      loading: 'Creating your account...',
      success: 'Account created, please sign in',
    });
  };

  const passwordToggle = (
    <InputGroupAddon align="inline-end">
      <InputGroupButton
        type="button"
        onClick={() => setShowPassword((s) => !s)}
        variant="secondary"
        size={'icon-sm'}
      >
        {showPassword ? <RiEyeLine /> : <RiEyeOffLine />}
      </InputGroupButton>
    </InputGroupAddon>
  );

  return (
    <form onSubmit={form.handleSubmit(signUp)}>
      <FieldSet>
        <FieldLegend className="text-center">Create an account</FieldLegend>
        <FieldDescription className="text-center">
          Join Pawstaka to browse the catalog and borrow books
        </FieldDescription>
        <FieldGroup>
          {/* username */}
          <Controller
            name="username"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Username</FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  placeholder="diaz.adrianz"
                  autoComplete="username"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          {/* email */}
          <Controller
            name="email"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Email</FieldLabel>
                <Input
                  {...field}
                  id={field.name}
                  type="email"
                  placeholder="john@example.com"
                  autoComplete="email"
                  aria-invalid={fieldState.invalid}
                />
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          {/* password */}
          <Controller
            name="password"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Password</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    {...field}
                    id={field.name}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="********"
                    autoComplete="new-password"
                    aria-invalid={fieldState.invalid}
                  />
                  {passwordToggle}
                </InputGroup>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          {/* confirm password */}
          <Controller
            name="matchPassword"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid}>
                <FieldLabel htmlFor={field.name}>Re-type password</FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    {...field}
                    id={field.name}
                    type={showPassword ? 'text' : 'password'}
                    placeholder="********"
                    autoComplete="new-password"
                    aria-invalid={fieldState.invalid}
                  />
                  {passwordToggle}
                </InputGroup>
                {fieldState.invalid && (
                  <FieldError errors={[fieldState.error]} />
                )}
              </Field>
            )}
          />

          <Field>
            <Button
              type="submit"
              disabled={!form.formState.isValid || form.formState.isSubmitting}
            >
              Sign up
            </Button>
            <FieldDescription className="text-center">
              Already have an account?
              <Button type="button" variant={'link'} size={'sm'} asChild>
                <Link to={'/auth/signin'}>Sign in</Link>
              </Button>
            </FieldDescription>
          </Field>
        </FieldGroup>
      </FieldSet>
    </form>
  );
}

export { SignUpForm };
