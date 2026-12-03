import * as y from 'yup';
import { strongPassword } from '@/utils/yup';

const USERNAME_REGEX = /^[a-zA-Z][a-zA-Z0-9._]*$/;

export const signInSchema = y.object({
  username: y
    .string()
    .trim()
    .required('Required')
    .test(
      'email-or-username',
      'Enter valid email or username',
      (val) =>
        !val || y.string().email().isValidSync(val) || USERNAME_REGEX.test(val)
    ),
  password: y.string().required('Required').min(8, 'Min 8 characters'),
});

export type SignInValues = y.InferType<typeof signInSchema>;

export const signUpSchema = y.object({
  username: y
    .string()
    .trim()
    .required('Required')
    .min(3, 'Min 3 characters')
    .max(30, 'Max 30 characters')
    .matches(
      USERNAME_REGEX,
      'Must start with a letter; only letters, numbers, dots, and underscores'
    ),
  email: y.string().trim().required('Required').email('Enter a valid email'),
  password: strongPassword.required('Required'),
  matchPassword: y
    .string()
    .required('Required')
    .oneOf([y.ref('password')], 'Passwords must match'),
});

export type SignUpValues = y.InferType<typeof signUpSchema>;
