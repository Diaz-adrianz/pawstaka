import { Card, CardContent } from '@/components/ui/card';
import { SignUpForm } from '@/features/auth';

const SignUpPage = () => {
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent>
          <SignUpForm />
        </CardContent>
      </Card>
    </div>
  );
};

export default SignUpPage;
