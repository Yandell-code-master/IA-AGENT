import { Command } from 'commander';
import { configManager } from '../config/config-manager.js';
import { SkillLoader } from '../client/skill-loader.js';

async function listSkills() {
  console.log('\n📦 Available Skills\n');
  
  const loader = new SkillLoader(configManager.getSkillsDirectory());
  const skills = await loader.loadAll();
  
  if (skills.length === 0) {
    console.log('No skills installed.\n');
    console.log('To add skills:');
    console.log('1. Create a ./skills directory');
    console.log('2. Add .skill.ts files with your custom tools');
    console.log('3. Restart the agent\n');
    return;
  }
  
  for (const skill of skills) {
    console.log(`\n## ${skill.name}`);
    if (skill.description) {
      console.log(`   ${skill.description}`);
    }
    if (skill.version) {
      console.log(`   Version: ${skill.version}`);
    }
    console.log('\n   Tools:');
    for (const tool of skill.tools) {
      console.log(`   - ${tool.name}: ${tool.description}`);
    }
  }
  
  console.log('\n');
}

const program = new Command();

program
  .name('my-ai-agent')
  .description('AI Agent CLI with MCP support')
  .version('1.0.0');

program
  .command('skills')
  .description('Manage skills')
  .action(() => {
    listSkills();
  });

program.parse(process.argv);

if (process.argv.length === 2) {
  listSkills();
}
