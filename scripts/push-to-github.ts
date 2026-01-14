// Script to push project to GitHub
import { createRepoAndPush } from '../server/github';
import { execSync } from 'child_process';

async function main() {
  const repoName = 'laneup-bowling-app';
  const description = 'LaneUp - Mobile-first bowling tournament discovery and organizer platform built with Expo React Native and Express.js';
  
  console.log('Creating GitHub repository...');
  const { username, repoUrl, cloneUrl } = await createRepoAndPush(repoName, description);
  
  console.log(`\nRepository: ${repoUrl}`);
  
  // Configure git remote
  try {
    execSync('git remote remove github 2>/dev/null || true', { stdio: 'inherit' });
  } catch (e) {}
  
  execSync(`git remote add github ${cloneUrl}`, { stdio: 'inherit' });
  console.log('Added github remote');
  
  // Push to GitHub
  console.log('\nPushing to GitHub...');
  execSync('git push -u github main --force', { stdio: 'inherit' });
  
  console.log(`\n✅ Success! Your project is now on GitHub:`);
  console.log(`   ${repoUrl}`);
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
