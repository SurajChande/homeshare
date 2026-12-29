import { Redirect } from 'expo-router';

export default function MyListingsRedirect() {
  return <Redirect href={{ pathname: '/', params: { tab: 'listings' } }} />;
}
