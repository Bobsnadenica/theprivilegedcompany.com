"""Install/uninstall the daily local reader in the current Mac login session."""
from pathlib import Path
import os
import plistlib
import subprocess
import sys
import editor

LABEL='com.theprivilegedcompany.judicial-radar.reader'
DOMAIN=f'gui/{os.getuid()}'
AGENT=Path.home()/'Library/LaunchAgents'/(LABEL+'.plist')
reader=editor.HOME/'reader.py'

def launch(*args):
    subprocess.run(['/bin/launchctl',*args],check=True)

def main():
    if sys.platform!='darwin' or sys.argv[1:] not in (['install'],['remove']):
        sys.exit('macOS: python3 -B schedule.py install | remove')
    editor.init()
    if sys.argv[1]=='remove':
        launch('bootout',DOMAIN+'/'+LABEL)
        AGENT.unlink()
        return
    if AGENT.exists():
        sys.exit('Already installed. Remove before replacing the reader.')
    editor.snapshot()
    # Do not execute mutable code from the public checkout in the background.
    AGENT.parent.mkdir(exist_ok=True,parents=True)
    reader.write_bytes(Path(editor.__file__).read_bytes())
    reader.chmod(0o600)
    config=dict(Label=LABEL,ProgramArguments=[sys.executable,'-I','-B',str(reader),'poll'],
                StartCalendarInterval={'Hour':8,'Minute':15},ProcessType='Background',
                StandardErrorPath=str(editor.HOME/'reader.err'))
    with AGENT.open('xb') as f:
        plistlib.dump(config,f)
    launch('bootstrap',DOMAIN,str(AGENT))
    launch('kickstart',DOMAIN+'/'+LABEL)

if __name__=='__main__':
    main()
