import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQuery } from "@tanstack/react-query";
import { 
  Search, 
  BarChart3, 
  AlertTriangle, 
  Palette, 
  Code, 
  Lightbulb,
  User,
  CheckCircle 
} from "lucide-react";

interface AgentRole {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
}

interface RoleSelectorProps {
  selectedRole: string;
  onRoleChange: (roleId: string) => void;
  compact?: boolean;
}

const ROLE_ICONS = {
  researcher: <Search className="h-5 w-5" />,
  analyst: <BarChart3 className="h-5 w-5" />,
  critic: <AlertTriangle className="h-5 w-5" />,
  designer: <Palette className="h-5 w-5" />,
  developer: <Code className="h-5 w-5" />,
  creative: <Lightbulb className="h-5 w-5" />
};

const ROLE_COLORS = {
  researcher: "bg-blue-100 text-blue-800 border-blue-200",
  analyst: "bg-green-100 text-green-800 border-green-200",
  critic: "bg-red-100 text-red-800 border-red-200",
  designer: "bg-purple-100 text-purple-800 border-purple-200",
  developer: "bg-gray-100 text-gray-800 border-gray-200",
  creative: "bg-yellow-100 text-yellow-800 border-yellow-200"
};

export default function RoleSelector({
  selectedRole,
  onRoleChange,
  compact = false
}: RoleSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const { data: rolesData, isLoading } = useQuery({
    queryKey: ['/api/agents'],
  });

  const roles = (rolesData as any)?.roles || [];
  const selectedRoleData = roles.find((role: AgentRole) => role.id === selectedRole);

  if (compact) {
    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <button className="px-2 sm:px-3 py-2 bg-gray-50 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium">
            {selectedRoleData ? (
              <>
                {ROLE_ICONS[selectedRole as keyof typeof ROLE_ICONS] || <User className="h-4 w-4" />}
                <span className="hidden sm:inline">{selectedRoleData.name}</span>
              </>
            ) : (
              <>
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">Select Role</span>
              </>
            )}
          </button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Select AI Agent Role</DialogTitle>
          </DialogHeader>
          <RoleGrid 
            roles={roles} 
            selectedRole={selectedRole} 
            onRoleChange={(roleId) => {
              onRoleChange(roleId);
              setIsOpen(false);
            }} 
          />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="h-5 w-5" />
          AI Agent Role
        </CardTitle>
        <CardDescription>
          Choose an AI agent specialized for your task
        </CardDescription>
      </CardHeader>
      <CardContent>
        <RoleGrid 
          roles={roles} 
          selectedRole={selectedRole} 
          onRoleChange={onRoleChange} 
        />
      </CardContent>
    </Card>
  );
}

function RoleGrid({ 
  roles, 
  selectedRole, 
  onRoleChange 
}: { 
  roles: AgentRole[]; 
  selectedRole: string; 
  onRoleChange: (roleId: string) => void; 
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {roles.map((role) => (
        <div
          key={role.id}
          className={`p-4 border rounded-lg cursor-pointer transition-all ${
            selectedRole === role.id
              ? `${ROLE_COLORS[role.id as keyof typeof ROLE_COLORS]} border-2 shadow-md`
              : "border-gray-200 hover:border-gray-300 hover:shadow-sm"
          }`}
          onClick={() => onRoleChange(role.id)}
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              {ROLE_ICONS[role.id as keyof typeof ROLE_ICONS] || <User className="h-4 w-4" />}
              <h3 className="font-medium">{role.name}</h3>
            </div>
            {selectedRole === role.id && (
              <CheckCircle className="h-4 w-4 text-green-600" />
            )}
          </div>
          
          <p className="text-sm text-gray-600 mb-3 line-clamp-2">
            {role.description}
          </p>
          
          <div className="flex flex-wrap gap-1">
            {role.capabilities.slice(0, 3).map((capability) => (
              <Badge key={capability} variant="secondary" className="text-xs">
                {capability}
              </Badge>
            ))}
            {role.capabilities.length > 3 && (
              <Badge variant="secondary" className="text-xs">
                +{role.capabilities.length - 3} more
              </Badge>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}